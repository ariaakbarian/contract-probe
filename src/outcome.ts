import { assertJson } from './json.ts';
import type { Outcome } from './types.ts';

export function checkResults(results: unknown, count: number, name: string): asserts results is Outcome[] {
  if (!Array.isArray(results) || results.length !== count) throw new Error(`${name}: invalid result count`);
  for (const result of results) {
    assertJson(result, name);
    if (result === null || typeof result !== 'object' || Array.isArray(result)) {
      throw new Error(`${name}: malformed validation result`);
    }
    if (!Object.hasOwn(result, 'success') || typeof result.success !== 'boolean') {
      throw new Error(`${name}: malformed validation result`);
    }
    const field = result.success ? 'value' : 'errors';
    if (!Object.hasOwn(result, field)) throw new Error(`${name}: missing result ${field}`);
  }
}
