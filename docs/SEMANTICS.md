# Comparison semantics

## The comparison domain

Contract Probe compares the behavior of two validators over a finite corpus of JSON-compatible values. It does not compare the validators' source code, infer every supported input, or establish which contract is correct.

The JavaScript side receives a cloned JSON value. The Python side receives a JSON serialization of the same value and validates it using Pydantic's JSON mode. This deliberately does not test Pydantic's Python-object mode, which can accept native values absent from JSON.

## Supported values

- `null`, booleans, and strings.
- Finite JavaScript numbers, with integer values restricted to the safe-integer range `[-9007199254740991, 9007199254740991]`.
- Dense arrays containing supported values and no extra properties.
- Plain objects, including null-prototype objects, whose own properties are enumerable data properties containing supported values.

Undefined, functions, symbols, BigInt, Dates, sets, maps, class instances, non-finite numbers, unsafe integers, sparse arrays, accessors, non-enumerable fields, symbol keys, and cycles fail the run. These checks prevent common silent changes during `structuredClone` or JSON transport. Shared acyclic references are allowed but identity is not part of equality.

Numbers retain JavaScript binary64 precision limits. Negative zero and zero are equal here. The tool does not compare the original lexical representation of a JSON document: `2`, `2.0`, and `2e0` are already the same number in a JavaScript configuration. Do not use this version to assess lexical-number preservation or arbitrary-precision protocols.

Accepted Python values use their JSON-mode serialized representation. Native Python dates, UUIDs, and other supported types can therefore appear as strings, but the tool does not normalize such strings further. Accepted Zod data must already belong to the supported JSON subset; a returned JavaScript Date is an operational error.

## Equality rules

| Situation | Result |
| --- | --- |
| One accepts, one rejects | Acceptance difference |
| Both accept, normalized values differ | Output difference |
| Both accept the same normalized value | Agreement |
| Both reject, even with different error wording | Agreement |
| Adapter crashes or returns unsupported data | Operational failure; no completed report |

Object key order does not matter. Array order does. Value types matter: `true`, `1`, and `"1"` differ. Missing fields differ from explicit null. Object prototypes and reference identities are not compared. Strings are compared exactly without Unicode, whitespace, timezone, or locale normalization.

## Evidence and execution

The corpus is snapshotted before awaiting validators. Each side receives an independent input copy, and left-side results are snapshotted before running the right side. This preserves report evidence against ordinary input or result mutations. Adapters may still have state within a batch. There is no process sandbox or guarantee that arbitrary schema code is pure.

An empty corpus makes no validator calls and reports zero checks. A report containing no differences only describes its submitted corpus. Add representative valid values, invalid values, boundary inputs, missing keys, explicit nulls, and application-specific edge cases before relying on a check in CI.

## Out of scope

Automatic test generation, counterexample shrinking, baseline management, raw JSON parser equivalence, schema translation, proof of equivalence, and automatic contract repair are not implemented. Model revisions may require updating an intentional contract and its regression cases together.
