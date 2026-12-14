import test from 'node:test';
import assert from 'node:assert/strict';
import { compareCases } from '../src/compare.ts';
import { assertJson } from '../src/json.ts';
import type { Json, Outcome, Validator, CompareOptions } from '../src/types.ts';

const validator = (fn: (value: Json) => Outcome, name = 'test'): Validator => ({
  name, async validateBatch(inputs) { return inputs.map(fn); }
});
const accept = validator(value => ({ success: true, value }));
const reject = validator(() => ({ success: false, errors: [] }));

test('finds acceptance differences with original input evidence', async () => {
  const report = await compareCases({ cases: [{ name: 'null', input: null }], left: accept, right: reject });
  assert.equal(report.findings[0].kind, 'acceptance');
  assert.equal(report.findings[0].input, null);
  assert.equal(report.agreements, 0);
});

test('detects changed output even when both accept', async () => {
  const report = await compareCases({ cases: [{ name: 'false text', input: 'false' }],
    left: validator(() => ({ success: true, value: true })),
    right: validator(() => ({ success: true, value: false })) });
  assert.equal(report.findings[0].kind, 'output');
});

test('compares booleans and numbers by JSON type', async () => {
  const report = await compareCases({ cases: [{ name: 'boolean', input: true }], left: accept,
    right: validator(() => ({ success: true, value: 1 })) });
  assert.equal(report.findings.length, 1);
});

test('ignores object key order, preserves array order', async () => {
  const report = await compareCases({ cases: [{ name: 'object', input: { a: 1, b: 2 } },
    { name: 'array', input: [1, 2] }], left: accept,
    right: validator(v => ({ success: true, value: Array.isArray(v) ? [2, 1] : { b: 2, a: 1 } })) });
  assert.deepEqual(report.findings.map(f => f.caseName), ['array']);
});

test('does not compare wording of rejection errors', async () => {
  const report = await compareCases({ cases: [{ name: 'bad', input: null }], left: reject,
    right: validator(() => ({ success: false, errors: [{ message: 'different wording' }] })) });
  assert.equal(report.agreements, 1);
});

test('isolates input mutation from evidence and the other validator', async () => {
  const input = { count: 1 };
  const report = await compareCases({ cases: [{ name: 'mutation', input }], left: validator(v => {
    (v as { count: number }).count = 2;
    return { success: true, value: v };
  }), right: accept });
  assert.equal(input.count, 1);
  assert.deepEqual(report.findings[0].input, { count: 1 });
  assert.deepEqual(report.findings[0].right, { success: true, value: { count: 1 } });
});

test('validator crashes are operational errors', async () => {
  await assert.rejects(compareCases({ cases: [{ name: 'crash', input: 1 }], left: {
    name: 'broken', async validateBatch() { throw new Error('schema bug'); }
  }, right: accept }), /schema bug/);
});

test('rejects missing batch results', async () => {
  await assert.rejects(compareCases({ cases: [{ name: 'one', input: 1 }], left: {
    name: 'broken', async validateBatch() { return []; }
  }, right: accept }), /result count/);
});

test('rejects non-JSON validator output', async () => {
  await assert.rejects(compareCases({ cases: [{ name: 'date', input: 1 }], left: validator(() => ({
    success: true, value: new Date() as unknown as Json
  })), right: accept }), /plain JSON object/);
});

test('requires unique case names', async () => {
  await assert.rejects(compareCases({ cases: [{ name: 'x', input: 1 }, { name: 'x', input: 2 }],
    left: accept, right: accept }), /unique/);
});

test('empty corpus reports zero checks without claiming equivalence', async () => {
  const neverCalled = validator(() => { throw new Error('Empty corpus should not execute validators'); });
  const report = await compareCases({ cases: [], left: neverCalled, right: neverCalled });
  assert.equal(report.total, 0);
  assert.equal(report.agreements, 0);
});

test('rejects invalid comparison configuration before executing validators', async () => {
  for (const options of [null, {}, { cases: {}, left: accept, right: accept },
    { cases: [], left: {}, right: accept }, { cases: [], left: accept, right: { name: ' ' } }]) {
    await assert.rejects(compareCases(options as unknown as CompareOptions));
  }
});

test('rejects malformed or incomplete adapter outcomes', async () => {
  for (const outcome of [null, {}, { success: 1 }, { success: true }, { success: false }, { success: true, value: undefined }]) {
    const broken: Validator = { name: 'broken', async validateBatch() { return [outcome] as Outcome[]; } };
    await assert.rejects(compareCases({ cases: [{ name: 'one', input: 1 }], left: broken, right: accept }));
  }
});

test('retains a snapshot when callers mutate case metadata during validation', async () => {
  const cases = [{ name: 'original', input: { count: 1 } }];
  const report = await compareCases({ cases, left: validator(() => {
    cases[0].name = 'changed';
    cases[0].input.count = 999;
    return { success: true, value: 1 };
  }), right: reject });
  assert.equal(report.findings[0].caseName, 'original');
  assert.deepEqual(report.findings[0].input, { count: 1 });
});

test('snapshots adapter outcomes before running the other validator', async () => {
  const shared: Outcome = { success: true, value: { count: 1 } };
  const report = await compareCases({ cases: [{ name: 'snapshot', input: null }],
    left: validator(() => shared), right: validator(() => {
      (shared.value as { count: number }).count = 9;
      return { success: true, value: { count: 9 } };
    }) });
  assert.deepEqual(report.findings[0].left, { success: true, value: { count: 1 } });
});

test('distinguishes missing fields from explicit null', async () => {
  const report = await compareCases({ cases: [{ name: 'missing', input: {} }], left: accept,
    right: validator(() => ({ success: true, value: { x: null } })) });
  assert.equal(report.findings[0].kind, 'output');
});

test('ignores object prototypes and key order within the supported JSON subset', async () => {
  const value = Object.assign(Object.create(null), { x: [1, { y: true }] });
  const report = await compareCases({ cases: [{ name: 'plain data', input: value }], left: accept,
    right: validator(() => ({ success: true, value: { x: [1, { y: true }] } })) });
  assert.equal(report.agreements, 1);
});

test('treats negative zero as zero', async () => {
  const report = await compareCases({ cases: [{ name: 'zero', input: -0 }], left: accept,
    right: validator(() => ({ success: true, value: 0 })) });
  assert.equal(report.agreements, 1);
});

test('rejects accessors without invoking them', () => {
  let calls = 0;
  const value = Object.defineProperty({}, 'x', { enumerable: true, get() { calls++; return 1; } });
  assert.throws(() => assertJson(value), /data property/);
  assert.equal(calls, 0);
});

test('rejects non-enumerable fields, symbols and decorated arrays', () => {
  const hidden = Object.defineProperty({}, 'hidden', { value: 1 });
  const symbolic = { [Symbol('x')]: 1 };
  const array = Object.assign([1], { extra: 'silently lost by JSON.stringify' });
  const arraySymbol = Object.assign([1], { [Symbol('x')]: 2 });
  for (const value of [hidden, symbolic, array, arraySymbol]) assert.throws(() => assertJson(value));
});

test('rejects inputs that would silently change during transport', () => {
  for (const value of [undefined, NaN, Infinity, 9007199254740992, { x: undefined }, new Date(), [, 1]]) {
    assert.throws(() => assertJson(value));
  }
  const cyclic: Record<string, unknown> = {};
  cyclic.self = cyclic;
  assert.throws(() => assertJson(cyclic), /cyclic/);
});
