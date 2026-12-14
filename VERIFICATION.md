# Verification record

## Environment

Local verification is performed on Windows with Node.js 24.19.0, npm 11.17.0, Python 3.14.5, TypeScript 5.9.3, Zod 4.6.7, and Pydantic 2.14.4.

## Observed results - 2026-12-14

| Check | Observed result |
| --- | --- |
| Clean JavaScript installation | `npm ci` succeeded in a new source folder using the committed lockfile |
| Clean Python installation | A new virtual environment was created without system site packages; all five packages installed from `requirements-lock.txt` |
| Dependency consistency | `pip check` reported no broken requirements |
| TypeScript | Strict `tsc --noEmit` check passed for source, examples, and tests |
| Regression suite | 45 passed, 0 failed, 0 skipped |
| Coverage command | Completed successfully with the same 45 passing tests |
| Disagreement demo | Exit 1; 8 cases, 3 agreements, 5 differences |
| Aligned demo | Exit 0; 8 cases, 8 agreements, 0 differences |
| README custom-schema example | Exit 1; 2 cases, 1 agreement, 1 output difference |
| Documentation | README snippets matched shipped examples and relative documentation links resolved |
| Handoff integrity | Executable source files matched the independently installed/tested source copy |

Dependency archives were supplied from existing package caches because registry access was unavailable. JavaScript dependencies were installed with `npm ci`, not copied from another `node_modules` directory. Python wheels were installed into a new isolated environment. No mock implementation substituted for either validation library.

Node's coverage report measured the selected TypeScript source files at 100.00% lines, 97.32% branches, and 100.00% functions. These figures describe that instrumentation and corpus; they exclude Python coverage and are not a guarantee of correctness or completeness.

The recorded check output is available in [docs/TEST_RESULTS.txt](docs/TEST_RESULTS.txt). Actual generated reports are included for the [disagreement demo](docs/reports/demo.json), [aligned demo](docs/reports/aligned.json), and [README example](docs/reports/my-contract.json).

## Limits of this verification

Local runtime checks were observed on Windows with Python 3.14.5 and Node 24.19.0. Python 3.10 syntax compatibility was statically checked; running the full suite on Python 3.10 or another operating system has not been observed locally.

The included GitHub Actions matrix is configured for Ubuntu/Windows and Python 3.10/3.14 with Node 24. Hosted CI has not yet been observed. No GitHub repository or registry package has been published by this handoff. No claim is made of production adoption, universal schema equivalence, or registry package-name availability.
