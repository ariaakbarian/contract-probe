import test from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { mkdtempSync, readFileSync, unlinkSync, rmdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const cli = fileURLToPath(new URL('../src/cli.ts', import.meta.url));
const equalConfig = fileURLToPath(new URL('./fixtures/equal-config.ts', import.meta.url));
const demoConfig = fileURLToPath(new URL('../examples/config.ts', import.meta.url));

test('CLI reports equality with exit code zero', () => {
  const result = spawnSync(process.execPath, [cli, equalConfig], { encoding: 'utf8' });
  assert.equal(result.status, 0, result.stderr);
  assert.match(result.stdout, /1 agreements, 0 differences/);
});

test('CLI distinguishes operational errors and invalid flags', () => {
  for (const args of [[], [equalConfig, '--bad'], [equalConfig, '--out'], [equalConfig + '.missing']]) {
    const result = spawnSync(process.execPath, [cli, ...args], { encoding: 'utf8' });
    assert.equal(result.status, 2);
    assert.match(result.stderr, /contract-probe:/);
  }
});

test('CLI writes actual cross-runtime findings and exits one', () => {
  const dir = mkdtempSync(join(tmpdir(), 'contract-probe-'));
  const output = join(dir, 'report.json');
  try {
    const result = spawnSync(process.execPath, [cli, demoConfig, '--out', output], { encoding: 'utf8' });
    assert.equal(result.status, 1, result.stderr);
    const report = JSON.parse(readFileSync(output, 'utf8'));
    assert.equal(report.total, 8);
    assert.equal(report.findings.length, 5);
    assert.match(result.stdout, /\[output\] false as text/);
  } finally {
    try { unlinkSync(output); } catch (error) { if ((error as NodeJS.ErrnoException).code !== 'ENOENT') throw error; }
    rmdirSync(dir);
  }
});
