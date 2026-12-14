import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';
import type { Validator } from './types.ts';
import { assertJson } from './json.ts';
import { checkResults } from './outcome.ts';

export type PythonOptions = {
  schemaPath: string; symbol?: string; python?: string; timeoutMs?: number; name?: string;
};

export function pythonAdapter(options: PythonOptions): Validator {
  if (!options || typeof options.schemaPath !== 'string' || !options.schemaPath.trim()) {
    throw new Error('schemaPath must be a nonempty string');
  }
  for (const key of ['symbol', 'python', 'name'] as const) {
    if (options[key] !== undefined && (typeof options[key] !== 'string' || !options[key]?.trim())) {
      throw new Error(`${key} must be a nonempty string`);
    }
  }
  const schemaPath = resolve(options.schemaPath);
  const timeoutMs = options.timeoutMs ?? 15000;
  if (!Number.isInteger(timeoutMs) || timeoutMs <= 0 || timeoutMs > 2147483647) {
    throw new Error('timeoutMs must be an integer between 1 and 2147483647');
  }
  return {
    name: options.name ?? 'Pydantic',
    async validateBatch(inputs) {
      assertJson(inputs);
      return new Promise((resolvePromise, reject) => {
        const child = spawn(options.python ?? process.env.PYTHON ?? 'python', [
          fileURLToPath(new URL('../python/runner.py', import.meta.url)),
          schemaPath, options.symbol ?? 'schema'
        ], { shell: false, windowsHide: true, env: { ...process.env, PYTHONIOENCODING: 'utf-8' } });
        let output = '', errors = '', settled = false;
        const finishError = (error: Error) => {
          if (settled) return;
          settled = true;
          clearTimeout(timer);
          child.kill();
          reject(error);
        };
        const timer = setTimeout(() => finishError(new Error('Python validator timed out')), timeoutMs);
        child.on('error', finishError);
        child.stdin.on('error', finishError);
        child.stdout.setEncoding('utf8');
        child.stderr.setEncoding('utf8');
        child.stdout.on('data', chunk => {
          output += chunk;
          if (Buffer.byteLength(output) > 8 * 1024 * 1024) finishError(new Error('Python output exceeded 8 MiB'));
        });
        child.stderr.on('data', chunk => {
          errors += chunk;
          if (Buffer.byteLength(errors) > 1024 * 1024) finishError(new Error('Python stderr exceeded 1 MiB'));
        });
        child.on('close', code => {
          if (settled) return;
          clearTimeout(timer);
          if (code !== 0) return finishError(new Error(`Python validator failed (${code}): ${errors.trim()}`));
          try {
            const response = JSON.parse(output);
            checkResults(response.results, inputs.length, options.name ?? 'Pydantic');
            settled = true;
            resolvePromise(response.results);
          } catch (error) { finishError(new Error(`Invalid Python response: ${(error as Error).message}`)); }
        });
        child.stdin.end(JSON.stringify({ inputs }));
      });
    }
  };
}
