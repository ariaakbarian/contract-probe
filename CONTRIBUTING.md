# Contributing

## Setup

Follow the platform-specific instructions in the README. Use `npm ci`, an isolated Python environment, and `requirements-lock.txt`. Set `PYTHON` to the environment's interpreter.

Before submitting a change:

```bash
npm run check
```

All source, comments, issues, and documentation for this repository should be written in English. Use synthetic data in examples and tests.

## Changes and tests

Add regression tests for observable changes in comparison semantics, transport handling, or adapters. Test real libraries when their behavior matters; use small stub adapters for comparator-specific tests. Keep operational failures distinct from ordinary validation rejections.

Update the API guide and comparison semantics when public behavior changes. Update the changelog with concise user-visible changes. Do not add a dependency unless the benefit justifies its runtime, installation, and maintenance cost.

The code uses Node-compatible erasable TypeScript. Do not introduce TypeScript runtime syntax unsupported by native type stripping. Python code should remain compatible with the minimum documented version.

## Reports

For a bug report, include runtime/dependency versions, the smallest synthetic schema/input pair that reproduces the issue, expected behavior, actual output, and the command exit code. Explain which contract your application expects; a disagreement alone does not establish a bug in either validation library.

## Dependencies

Commit `package-lock.json` for JavaScript changes. Update and verify the complete Python lockfile for Python dependency changes. Do not commit `node_modules`, `.venv`, caches, or generated local reports.
