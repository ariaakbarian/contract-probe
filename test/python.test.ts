import test from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { pythonAdapter } from '../src/python.ts';
import type { Json, PythonOptions } from '../src/index.ts';

const schemaPath = fileURLToPath(new URL('../examples/schema.py', import.meta.url));
const adapter = pythonAdapter({ schemaPath });

test('real Pydantic JSON-mode coercion, rejection and extra-field stripping', async () => {
  const results = await adapter.validateBatch([
    { enabled: 'false', count: '2' },
    { enabled: '0', count: 2 },
    { enabled: 'hello', count: 2 },
    { enabled: true, count: '' },
    { enabled: true, count: null },
    { enabled: true, count: 1.5 },
    { enabled: false, count: 3, extra: 'ignored' }
  ]);
  assert.deepEqual(results[0], { success: true, value: { enabled: false, count: 2 } });
  assert.deepEqual(results[1], { success: true, value: { enabled: false, count: 2 } });
  for (const i of [2, 3, 4, 5]) assert.equal(results[i].success, false);
  assert.deepEqual(results[6], { success: true, value: { enabled: false, count: 3 } });
});

test('missing Python executable is an operational failure', async () => {
  await assert.rejects(pythonAdapter({ schemaPath, python: 'contract-probe-nonexistent-python' }).validateBatch([1]), /ENOENT/);
});

test('missing schema fails rather than becoming a validation rejection', async () => {
  await assert.rejects(pythonAdapter({ schemaPath: schemaPath + '.missing' }).validateBatch([1]), /Python validator failed/);
});

test('missing exported symbol is an operational failure', async () => {
  await assert.rejects(pythonAdapter({ schemaPath, symbol: 'missing_schema' }).validateBatch([1]), /Python validator failed/);
});

test('bounded Python execution terminates a stuck schema', async () => {
  const stuckPath = fileURLToPath(new URL('./fixtures/stuck.py', import.meta.url));
  await assert.rejects(pythonAdapter({ schemaPath: stuckPath, timeoutMs: 200 }).validateBatch([1]), /timed out/);
});

test('Python adapter validates options including the supported timer range', () => {
  for (const options of [{ schemaPath: '' }, { schemaPath, symbol: '' }, { schemaPath, python: ' ' },
    { schemaPath, name: '' }, ...[0, -1, NaN, Infinity, 0.1, 2147483648].map(timeoutMs => ({ schemaPath, timeoutMs }))]) {
    assert.throws(() => pythonAdapter(options as PythonOptions));
  }
});

test('Python adapter rejects unsupported inputs before JSON transport', async () => {
  await assert.rejects(adapter.validateBatch([{ x: undefined } as unknown as Json]), /expected JSON/);
});

test('Pydantic serializers execute exactly once for each accepted input', async () => {
  const path = fileURLToPath(new URL('./fixtures/serializer.py', import.meta.url));
  const results = await pythonAdapter({ schemaPath: path }).validateBatch([{ value: 7 }, { value: 8 }]);
  assert.deepEqual(results, [{ success: true, value: { value: 1 } }, { success: true, value: { value: 2 } }]);
});

test('Python import and validation print statements do not corrupt the protocol', async () => {
  const path = fileURLToPath(new URL('./fixtures/noisy.py', import.meta.url));
  assert.deepEqual(await pythonAdapter({ schemaPath: path }).validateBatch(['hello']), [{ success: true, value: 'HELLO' }]);
});

test('Python custom validator implementation errors are operational failures', async () => {
  const path = fileURLToPath(new URL('./fixtures/exceptions.py', import.meta.url));
  await assert.rejects(pythonAdapter({ schemaPath: path }).validateBatch([1]), /Custom validator implementation failed/);
});

test('Python non-finite serialized outputs fail instead of silently becoming null', async () => {
  const path = fileURLToPath(new URL('./fixtures/nonfinite.py', import.meta.url));
  await assert.rejects(pythonAdapter({ schemaPath: path }).validateBatch(['NaN']), /Python validator failed/);
});

test('Python response output limits terminate excessively noisy schemas', async () => {
  const path = fileURLToPath(new URL('./fixtures/oversized.py', import.meta.url));
  const previous = process.env.CONTRACT_PROBE_TEST_LIMIT;
  try {
    delete process.env.CONTRACT_PROBE_TEST_LIMIT;
    await assert.rejects(pythonAdapter({ schemaPath: path }).validateBatch([1]), /output exceeded 8 MiB/);
    process.env.CONTRACT_PROBE_TEST_LIMIT = 'stderr';
    await assert.rejects(pythonAdapter({ schemaPath: path }).validateBatch([1]), /stderr exceeded 1 MiB/);
  } finally {
    if (previous === undefined) delete process.env.CONTRACT_PROBE_TEST_LIMIT;
    else process.env.CONTRACT_PROBE_TEST_LIMIT = previous;
  }
});
