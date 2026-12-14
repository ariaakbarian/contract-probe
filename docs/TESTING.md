# Testing and verification

## Required checks

Install JavaScript dependencies with `npm ci` and Python dependencies into an isolated environment with `pip install -r requirements-lock.txt`. Set `PYTHON` to that environment's interpreter, as shown in the README.

```bash
npm run typecheck
npm test
npm run check
npm run test:coverage
```

`typecheck` runs TypeScript in strict, no-emit mode over source, examples, and tests. `test` runs Node's built-in test runner directly on TypeScript. `check` runs typechecking followed by tests. `test:coverage` adds Node's coverage report and selects source files instead of fixture files for coverage.

No mocked replacement for Zod or Pydantic is used in the cross-runtime integration tests. Small stub validators are used for independent comparator and adapter-protocol unit tests.

## Coverage of behavior

| Area | Verified behavior |
| --- | --- |
| Comparator | Acceptance/output differences, rejection agreement, nested values, types, key/array order, missing versus null, negative zero |
| Evidence | Input isolation, original-corpus snapshots, and snapshots of adapter results |
| Input domain | Unsafe numbers, non-finite values, cycles, sparse/decorated arrays, symbols, accessors, hidden fields, class instances |
| Configuration | Empty corpus, invalid configuration, duplicate names, malformed adapter results |
| Zod | Actual coercion behavior, async transforms, schema exceptions, and supported output checks |
| Pydantic | Actual JSON-mode coercion, validation errors, extra-field stripping, serialization, and noisy schemas |
| Runtime failures | Missing interpreter/file/symbol, schema implementation exceptions, non-finite outputs, timeout, stdout/stderr limits |
| CLI | Exit codes, invalid arguments, JSON output, and a disagreement demo |
| Contract fix | The same regression corpus agrees when both example schemas are explicitly strict |

The timeout fixture intentionally blocks inside a child process. The output-limit fixture writes bounded multi-megabyte buffers to the child pipes. These tests are expected to fail those child executions and pass the parent assertions.

## Demos

`npm run demo` must exit 1 and report 8 cases, 3 agreements, and 5 differences. `npm run demo:aligned` must exit 0 and report 8 cases, 8 agreements, and no differences. Treating the first command's nonzero exit as a broken installation is a mistake.

## CI

The supplied workflow runs `npm run check` on Ubuntu and Windows with Python 3.10 and 3.14, using Node 24. It installs the committed npm lockfile and Python lockfile and runs `pip check`.

The workflow becomes active when `.github/workflows/test.yml` is committed at the repository root and GitHub Actions is enabled. Only [VERIFICATION.md](../VERIFICATION.md) records checks actually observed locally; this document describes configured coverage and the intended hosted matrix.

## Adding a regression

1. Reproduce the behavior using synthetic data and real schemas.
2. Name the case after the contract issue rather than a vague label.
3. Assert the kind of disagreement and the relevant normalized values.
4. If the schema contract changes, add or update an aligned example and explain the choice.
5. Run `npm run check` and update documentation when public behavior changes.

Avoid relying on full Pydantic or Zod error-message wording unless wording is the behavior being tested. The comparator intentionally ignores differences in rejection wording.
