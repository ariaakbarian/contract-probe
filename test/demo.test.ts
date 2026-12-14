import test from 'node:test';
import assert from 'node:assert/strict';
import { compareCases } from '../src/compare.ts';

test('real Zod and Pydantic reproduce the documented cross-runtime differences', async () => {
  const { default: config } = await import('../examples/config.ts');
  const report = await compareCases(config);
  assert.equal(report.total, 8);
  assert.equal(report.agreements, 3);
  assert.deepEqual(report.findings.map(f => [f.caseName, f.kind]), [
    ['false as text', 'output'], ['zero as text', 'output'], ['arbitrary text', 'acceptance'],
    ['empty numeric text', 'acceptance'], ['null numeric value', 'acceptance']
  ]);
});

test('explicitly aligned strict schemas agree on the same corpus', async () => {
  const { default: config } = await import('../examples/aligned-config.ts');
  const report = await compareCases(config);
  assert.equal(report.total, 8);
  assert.equal(report.agreements, 8);
  assert.deepEqual(report.findings, []);
});
