# API reference

All public exports are available from `src/index.ts`. This repository currently runs `.ts` source directly through Node's native type stripping; there is no compiled distribution or npm release.

## Types

```typescript
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Case = { name: string; input: Json };
type Outcome =
  | { success: true; value: Json }
  | { success: false; errors: Json };

type Validator = {
  name: string;
  validateBatch(inputs: Json[]): Promise<Outcome[]>;
};

type CompareOptions = { cases: Case[]; left: Validator; right: Validator };
```

`Finding`, `Report`, and `PythonOptions` are also exported. Runtime validation narrows the allowed `Json` values beyond what TypeScript can express: non-finite numbers, unsafe integers, non-data properties, and cyclic structures are rejected.

## `compareCases(options): Promise<Report>`

Validates the comparison configuration, snapshots the corpus, runs the left and then the right adapter, and compares their outcomes. Case names must be unique nonempty strings. Both validators need nonempty names and a `validateBatch` function.

Each adapter receives an independent copy. Adapter results are validated and snapshotted before the next adapter runs. Empty corpora return zero checks and do not execute either adapter. A zero-difference result never proves equivalence for untested inputs.

Rejected promises and exceptions propagate as operational failures. The CLI converts these to exit code 2.

## `zodAdapter(schema, name = 'Zod'): Validator`

Accepts a schema exposing `safeParseAsync(input)`. The schema is called once per input, in order, and asynchronous refinements/transforms are awaited. Accepted data must already satisfy the supported JSON subset; arbitrary objects are not automatically stringified. Rejection issues are converted to JSON diagnostic data.

Exceptions from schema code propagate. In-process JavaScript execution is not subject to the Python timeout.

## `pythonAdapter(options): Validator`

| Option | Type | Default | Behavior |
| --- | --- | --- | --- |
| `schemaPath` | `string` | Required | Path to an importable Python schema file; resolved against the working directory when the adapter is created |
| `symbol` | `string` | `schema` | Top-level module attribute passed to Pydantic `TypeAdapter` |
| `python` | `string` | `PYTHON`, then `python` | Executable name or path; do not include command-line arguments |
| `timeoutMs` | `number` | `15000` | Whole-batch timeout including process startup and imports; integer from 1 to 2147483647 |
| `name` | `string` | `Pydantic` | Report label |

```typescript
pythonAdapter({ schemaPath: '/project/models.py', symbol: 'RequestModel' });
pythonAdapter({ schemaPath: '/project/models.py', symbol: 'RequestType', python: 'python3' });
```

The symbol can be a `BaseModel` subclass or a supported type annotation such as `list[int]`. The adapter starts a new Python process for each `validateBatch` call and loads the schema once per batch. Module state is shared between cases within that batch and resets in the next batch.

The parent environment is inherited with UTF-8 Python I/O. The schema's directory is added to Python's import path for sibling imports. Package-relative imports and application-specific environment setup are not automatically reconstructed.

Requests are JSON batches. Pydantic validates with `validate_json`; accepted data is serialized once using `dump_python(mode='json')`. Validation errors are ordinary rejections. Import errors, implementation exceptions, serialization failures, and protocol failures abort the batch.

The process output is capped at 8 MiB stdout and 1 MiB stderr. Normal Python `print()` calls during schema import/validation are redirected to stderr. Successful stderr is not included in the report. Raw writes, native-library output, or background threads may still corrupt the protocol, which then fails the run. Limits are operational safeguards, not isolation from hostile code or a guarantee to terminate child process trees spawned by schemas.

## Report format

```json
{
  "formatVersion": 1,
  "validators": { "left": "Zod", "right": "Pydantic" },
  "total": 1,
  "agreements": 0,
  "findings": [
    {
      "caseName": "text boolean",
      "input": { "enabled": "false" },
      "kind": "output",
      "left": { "success": true, "value": { "enabled": true } },
      "right": { "success": true, "value": { "enabled": false } }
    }
  ]
}
```

`kind` is `acceptance` or `output`. Each differing case contributes one finding. Agreement counts include cases where both reject. Agreeing cases are not included in `findings`. Reports contain submitted values and validation diagnostics; choose appropriate retention and access controls for your own data.

Complete generated examples: [disagreement report](reports/demo.json), [aligned report](reports/aligned.json), and [README example report](reports/my-contract.json).

## Custom adapters

```typescript
import type { Validator } from '../src/index.ts';

const identity: Validator = {
  name: 'Identity',
  async validateBatch(inputs) {
    return inputs.map(value => ({ success: true, value }));
  },
};
```

Return exactly one outcome per input in the original order. Throw/reject when execution fails; do not turn operational failures into `{ success: false }`. Put normal schema rejection information in `errors` as JSON data.

TypeScript interfaces do not replace runtime validation. Invalid counts, malformed envelopes, and unsupported result data fail the comparison. Adapters should be deterministic for meaningful regression results; Contract Probe does not detect or repair nondeterminism.
