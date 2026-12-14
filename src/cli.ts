import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { compareCases } from './compare.ts';

try {
  const [configPath, flag, outputPath, ...extra] = process.argv.slice(2);
  if (!configPath || (flag && (flag !== '--out' || !outputPath)) || extra.length) {
    throw new Error('Usage: node src/cli.ts <config.ts> [--out report.json]');
  }
  const { default: config } = await import(pathToFileURL(resolve(configPath)).href);
  const report = await compareCases(config);
  if (outputPath) {
    const target = resolve(outputPath);
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, JSON.stringify(report, null, 2) + '\n');
  }
  console.log(`${report.total} cases: ${report.agreements} agreements, ${report.findings.length} differences`);
  for (const finding of report.findings) {
    console.log(`\n[${finding.kind}] ${finding.caseName}\n  input: ${JSON.stringify(finding.input)}`);
    console.log(`  ${report.validators.left}: ${JSON.stringify(finding.left)}`);
    console.log(`  ${report.validators.right}: ${JSON.stringify(finding.right)}`);
  }
  process.exitCode = report.findings.length ? 1 : 0;
} catch (error) {
  console.error(`contract-probe: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 2;
}
