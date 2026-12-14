# Contract Probe

**Catch validation disagreements between TypeScript and Python before they reach your users.**

Contract Probe runs the same JSON inputs through real **Zod** and **Pydantic** schemas. It reports whether the schemas disagree about accepting an input or about the value produced after coercion, defaults, stripping, or custom transformations.

```text
Input: { "enabled": "false", "count": "2" }

Zod:      { "enabled": true,  "count": 2 }
Pydantic: { "enabled": false, "count": 2 }

Finding: output difference
```

Both validators accept that input. A test that checks only success or failure misses the disagreement.

**Status:** version 0.1.1, an early developer tool. Install and run it from this repository. It has not been published to npm or PyPI, and the package name has not been reserved. The examples are regression fixtures, not a claim of production adoption or complete schema equivalence.

## Features

- Compares actual schemas instead of approximating their rules in another implementation.
- Detects acceptance differences and normalized JSON output differences.
- Provides a TypeScript API, CLI, JSON reports, and CI-friendly exit codes.
- Supports asynchronous Zod transformations and custom Pydantic validators.
- Preserves original evidence and isolates adapter input mutations.
- Treats broken schemas, process failures, unsupported data, and timeouts as operational errors.
- Includes strict TypeScript checks, regression tests, and a GitHub Actions workflow.

## Requirements

| Component | Requirement |
| --- | --- |
| Node.js | 24 or newer; Node 24 is the CI target |
| Python | 3.10 or newer; the configured CI matrix targets 3.10 and 3.14 |
| npm | Bundled with a supported Node installation |
| Python dependencies | Install using `requirements-lock.txt` |

Actual local verification is recorded in [VERIFICATION.md](VERIFICATION.md). Configured CI targets are not a claim that hosted CI has already run.

## Quick start

Extract the source archive, or clone your repository, then open a terminal in the folder containing `package.json`.

### Windows PowerShell

```powershell
npm ci
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements-lock.txt
$env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
npm run check
npm run demo:aligned
```

The aligned demo should print:

```text
8 cases: 8 agreements, 0 differences
```

If `python` opens the Microsoft Store, use `py -3.14 -m venv .venv`, or the absolute path to your installed interpreter. Activating the environment is optional because the commands above use its executable explicitly.

### macOS or Linux

```bash
npm ci
python3 -m venv .venv
.venv/bin/python -m pip install -r requirements-lock.txt
export PYTHON="$PWD/.venv/bin/python"
npm run check
npm run demo:aligned
```

Some Linux installations require their distribution's `python3-venv` package before creating a virtual environment.

### Reproduce a disagreement

```bash
npm run demo
```

Expected summary:

```text
8 cases: 3 agreements, 5 differences
```

**This command intentionally exits with code 1.** The example contains two output disagreements and three acceptance disagreements. Its full report is written to `reports/demo.json`.

`npm run demo:aligned` checks the same corpus with explicitly strict schemas and writes `reports/aligned.json`. Choosing strict schemas changes the contract: text coercion is rejected on both sides. This is a deliberate example fix, not an automatic recommendation for every application.

## Compare your own schemas

Create `examples/my-schema.py`:

```python
from pydantic import BaseModel


class schema(BaseModel):
    enabled: bool
```

Create `examples/my-config.ts`:

```typescript
import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import { zodAdapter, pythonAdapter } from '../src/index.ts';
import type { CompareOptions } from '../src/index.ts';

const config: CompareOptions = {
  left: zodAdapter(z.object({ enabled: z.coerce.boolean() })),
  right: pythonAdapter({
    schemaPath: fileURLToPath(new URL('./my-schema.py', import.meta.url)),
  }),
  cases: [
    { name: 'actual boolean', input: { enabled: false } },
    { name: 'text boolean', input: { enabled: 'false' } },
  ],
};

export default config;
```

Run:

```bash
node src/cli.ts examples/my-config.ts --out reports/my-contract.json
```

Expect two cases, one agreement, and one output difference. This command exits with code 1. Model files and config modules execute code; use schemas you trust and synthetic or appropriately redacted examples.

For application code rather than the CLI:

```typescript
import { compareCases } from './src/index.ts';
import config from './examples/config.ts';

const report = await compareCases(config);
console.log(report.findings);
```

The source-relative import is intentional: this version is a private repository package, not an npm installation instruction.

## Exit codes

| Code | Meaning | Typical cause |
| --- | --- | --- |
| `0` | No differences in the submitted corpus | Both sides agree on all supplied cases |
| `1` | At least one difference | Different acceptance or normalized output |
| `2` | Comparison could not complete | Bad config, missing interpreter, schema exception, timeout, invalid adapter response, or unsupported value |

A complete JSON report is written only after comparison succeeds. An operational failure does not replace an older report already at the requested path. Always inspect the exit code before consuming a report.

## Documentation

| Guide | Contents |
| --- | --- |
| [API reference](docs/API.md) | Types, functions, adapter options, report format, and custom adapters |
| [Comparison semantics](docs/SEMANTICS.md) | Supported data, Python JSON mode, equality rules, and limitations |
| [Testing](docs/TESTING.md) | Checks, regression coverage, fixture behavior, and CI targets |
| [Troubleshooting](docs/TROUBLESHOOTING.md) | Setup, interpreter selection, errors, and expected demo failures |
| [Design and roadmap](docs/DESIGN.md) | Architecture, related approaches, scope, and next milestones |
| [GitHub setup](docs/GITHUB.md) | Uploading the repository and checking its first CI run |
| [Contributing](CONTRIBUTING.md) | Development setup and change requirements |
| [Verification record](VERIFICATION.md) | Commands and results actually verified for this copy |

## Development

```bash
npm run typecheck
npm test
npm run check
npm run test:coverage
```

Set `PYTHON` to an interpreter containing the locked Python dependencies before running integration tests. `npm run check` runs both the typecheck and all tests. `test:coverage` uses Node's built-in coverage support; it does not prove correctness.

## Limitations

Cases are supplied manually. This version does not generate boundary inputs, shrink counterexamples, prove equivalence, or automatically repair schemas. Error messages are not compared when both validators reject. Only a defined JSON subset is supported; see [comparison semantics](docs/SEMANTICS.md).

The Python subprocess has time and output limits. In-process JavaScript validators have no execution timeout and must terminate themselves. The tool is not a security sandbox.

## License

[MIT](LICENSE).
