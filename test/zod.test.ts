import test from 'node:test';
import assert from 'node:assert/strict';
import { zodAdapter } from '../src/zod.ts';
import { z } from 'zod';
import type { Json } from '../src/types.ts';

test('Zod adapter forwards async schema results and failures', async () => {
  // Adapter protocol test; real Zod integration is separately exercised by demo.test.ts.
  const adapter = zodAdapter({ async safeParseAsync(input) {
    return input === 'ok' ? { success: true as const, data: { value: 1 } }
      : { success: false as const, error: { issues: [{ code: 'custom', path: [] }] } };
  } });
  assert.deepEqual(await adapter.validateBatch(['ok', 'bad']), [
    { success: true, value: { value: 1 } }, { success: false, errors: [{ code: 'custom', path: [] }] }
  ]);
});

test('real asynchronous Zod transforms are awaited', async () => {
  const schema = z.string().transform(async value => value.toUpperCase());
  assert.deepEqual(await zodAdapter(schema).validateBatch(['ok']), [{ success: true, value: 'OK' }]);
});

test('Zod adapter rejects non-JSON inputs and successful outputs when used directly', async () => {
  await assert.rejects(zodAdapter(z.unknown()).validateBatch([undefined as unknown as Json]), /expected JSON/);
  await assert.rejects(zodAdapter(z.string().transform(() => new Date())).validateBatch(['x']), /plain JSON object/);
});

test('Zod adapter does not hide exceptions from refinements', async () => {
  const adapter = zodAdapter({ async safeParseAsync() { throw new Error('refinement bug'); } });
  await assert.rejects(adapter.validateBatch(['x']), /refinement bug/);
});
