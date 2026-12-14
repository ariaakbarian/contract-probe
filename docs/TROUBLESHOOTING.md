# Troubleshooting

## `npm run demo` exits with code 1

Expected. It deliberately detects five disagreements. Run `npm run demo:aligned` for the zero-difference example. Run `npm run check` to check the tool itself.

## Python opens the Microsoft Store on Windows

The `python` command may resolve to an app-execution alias. Use a real installed interpreter, such as `py -3.14`, to create `.venv`. Then point the adapter to `.venv\Scripts\python.exe` using `PYTHON`. The variable contains an executable path only, without arguments or extra surrounding quote characters in its value.

## `ModuleNotFoundError: No module named 'pydantic'`

The selected interpreter differs from the one where dependencies were installed. In PowerShell:

```powershell
$env:PYTHON = (Resolve-Path .\.venv\Scripts\python.exe).Path
& $env:PYTHON -m pip install -r requirements-lock.txt
& $env:PYTHON -c "import sys, pydantic; print(sys.executable); print(pydantic.__version__)"
```

In Bash:

```bash
export PYTHON="$PWD/.venv/bin/python"
"$PYTHON" -m pip install -r requirements-lock.txt
"$PYTHON" -c 'import sys, pydantic; print(sys.executable); print(pydantic.__version__)'
```

## `ERR_MODULE_NOT_FOUND` for Zod or TypeScript

Run `npm ci` from the directory containing `package.json`. Do not upload or copy `node_modules` from another machine as the installation method. Registry/network failures are dependency-download problems, not validation disagreements.

## Node cannot run `.ts` files

Use Node 24 or newer. This prototype relies on native TypeScript type stripping and a typecheck configured with `erasableSyntaxOnly`. It does not transpile TypeScript features requiring emitted runtime code.

## A schema file or symbol cannot be loaded

`schemaPath` must identify a Python source file. The default attribute is `schema`; set `symbol` if you export another name. Use `new URL(..., import.meta.url)` with `fileURLToPath` to make paths independent of the current working directory. Imports requiring an installed application package need that package in the chosen Python environment.

## Timeout or output limit

`timeoutMs` covers the whole Python batch, including startup and imports. Increase it explicitly for a trusted slow schema, split large corpora, or reduce import work. The stdout/stderr caps are fixed. Remove verbose debug output or reduce the corpus if an intentional workload exceeds them. A timeout does not enforce a time limit on JavaScript validators.

## Unsupported JSON value

Use strings for dates, decimal values requiring exact representation, and integers outside JavaScript's safe range when that matches your API contract. Do not silently cast unsupported data merely to make a test pass. Accessors, undefined, decorated arrays, symbols, and class instances are rejected to prevent transport from silently changing the evidence.

## Custom validation code throws

An ordinary schema rejection should use the validator library's supported validation mechanism. A Python `TypeError`, import error, failed serializer, or thrown JavaScript exception is an operational failure. Fix that exception before interpreting the comparison as a contract result.

## A report exists after an operational error

It may be an older report. Exit code 2 means no fresh completed comparison report was produced. Always gate report consumption on the process exit code. This version leaves an existing output file untouched when comparison fails.
