import { assertJson, equalJson } from './json.ts';
import { checkResults } from './outcome.ts';
import type { CompareOptions, Report } from './types.ts';

export async function compareCases(options: CompareOptions): Promise<Report> {
  if (!options || typeof options !== 'object') throw new Error('Expected comparison options');
  const { cases, left, right } = options;
  if (!Array.isArray(cases)) throw new Error('cases must be an array');
  for (const [side, validator] of Object.entries({ left, right })) {
    if (!validator || typeof validator.name !== 'string' || !validator.name.trim()
      || typeof validator.validateBatch !== 'function') {
      throw new Error(`${side}: expected a named validator with validateBatch`);
    }
  }
  const names = new Set<string>();
  for (const item of cases) {
    if (!item || typeof item.name !== 'string' || !item.name.trim() || names.has(item.name)) {
      throw new Error('Every case needs a unique, nonempty name');
    }
    names.add(item.name);
    assertJson(item.input);
  }
  const corpus = cases.map(c => ({ name: c.name, input: structuredClone(c.input) }));
  const inputs = corpus.map(c => c.input);
  // Isolate mutating validators from each other and from the recorded evidence.
  const leftResults = inputs.length ? await left.validateBatch(structuredClone(inputs)) : [];
  checkResults(leftResults, corpus.length, left.name);
  const a = structuredClone(leftResults);
  const rightResults = inputs.length ? await right.validateBatch(structuredClone(inputs)) : [];
  checkResults(rightResults, corpus.length, right.name);
  const b = structuredClone(rightResults);
  const findings: Report['findings'] = [];
  for (let i = 0; i < corpus.length; i++) {
    const l = a[i], r = b[i];
    const kind = l.success !== r.success ? 'acceptance'
      : l.success && r.success && !equalJson(l.value, r.value) ? 'output' : null;
    if (kind) findings.push({ caseName: corpus[i].name, input: corpus[i].input, kind, left: l, right: r });
  }
  return { formatVersion: 1, validators: { left: left.name, right: right.name }, total: corpus.length,
    agreements: corpus.length - findings.length, findings };
}
