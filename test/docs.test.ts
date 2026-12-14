import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { compareCases } from '../src/compare.ts';

const root = fileURLToPath(new URL('../', import.meta.url));
const readme = readFileSync(join(root, 'README.md'), 'utf8');

test('README custom-schema snippets match the shipped, typechecked examples', () => {
  const normalize = (value: string) => value.replaceAll('\r\n', '\n').trim().replace(/\n{3,}/g, '\n\n');
  for (const [language, file] of [['python', 'my-schema.py'], ['typescript', 'my-config.ts']]) {
    const snippet = [...readme.matchAll(new RegExp('```' + language + '\\n([\\s\\S]*?)```', 'g'))][0]?.[1];
    assert.ok(snippet, `Missing README ${language} example`);
    assert.equal(normalize(snippet), normalize(readFileSync(join(root, 'examples', file), 'utf8')));
  }
});

test('README custom-schema example produces its documented result', async () => {
  const { default: config } = await import('../examples/my-config.ts');
  const report = await compareCases(config);
  assert.equal(report.total, 2);
  assert.equal(report.agreements, 1);
  assert.equal(report.findings[0].kind, 'output');
  assert.deepEqual(report.findings[0].left, { success: true, value: { enabled: true } });
  assert.deepEqual(report.findings[0].right, { success: true, value: { enabled: false } });
});

test('documentation links resolve to files included in the repository', () => {
  const markdown = readdirSync(root).filter(name => name.endsWith('.md')).map(name => join(root, name));
  markdown.push(...readdirSync(join(root, 'docs')).filter(name => name.endsWith('.md')).map(name => join(root, 'docs', name)));
  for (const path of markdown) {
    const content = readFileSync(path, 'utf8');
    for (const match of content.matchAll(/\[[^\]]+\]\(([^)]+)\)/g)) {
      const target = match[1];
      if (/^(https?:|#)/.test(target)) continue;
      assert.ok(existsSync(resolve(dirname(path), target.split('#')[0])), `Broken link in ${path}: ${target}`);
    }
  }
});
