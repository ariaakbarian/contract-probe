# Design and roadmap

## Problem

Applications often validate the same request independently in a TypeScript frontend and a Python backend. Similar-looking schema declarations can disagree about coercion, missing fields, defaults, unknown keys, and custom transformations. A boolean acceptance check also misses cases where both sides accept but produce different values.

The hypothesis behind Contract Probe is that a small shared regression corpus makes these disagreements easier to identify and resolve in existing projects. This hypothesis still needs validation with independent users. Demonstrating a technical difference is not proof of product demand.

## Architecture

The comparison core consumes JSON cases and two batch adapters. A Zod adapter executes the supplied schema in Node. A Pydantic adapter invokes a Python runner over JSON pipes. Both adapters produce a common result envelope. The core compares acceptance and normalized values; the CLI optionally writes a report and sets an exit code.

The comparator does not depend on either validator's schema syntax. Additional runtimes can implement the batch protocol without rewriting the comparison algorithm.

## Decisions

- Run real existing schemas, preserving their actual behavior.
- Use explicit JSON-mode semantics rather than comparing language-native objects.
- Preserve original evidence and validate transport/result shapes.
- Distinguish invalid data from broken execution.
- Compare output data structurally, without comparing rejection wording.
- Keep version 0.1 small: manually supplied cases, no automatic repair.

## Related approaches

- [Zod](https://zod.dev/api) and [Pydantic](https://docs.pydantic.dev/latest/concepts/conversion_table/) are the initial validation engines.
- [pydantic2zod](https://github.com/argyle-engineering/pydantic2zod) generates schemas between ecosystems. Generation and observed-behavior testing address different parts of the problem.
- [dhi](https://github.com/justrach/dhi) explores a shared validation implementation across languages. Contract Probe keeps the project's existing engines.

These are related projects, not an exhaustive competitor survey. No claim is made that Contract Probe is the first tool of its kind.

## Proposed milestones

1. Test existing schemas from at least two independent projects and record whether findings lead to useful contract fixes.
2. Generate deterministic boundary mutations from valid example inputs.
3. Minimize counterexamples while preserving the disagreement kind and relevant field.
4. Add explicit expected differences and baseline comparison for CI.
5. Prepare a stable distributable package only after the API and demand are clearer.

Version 0.1.1 adds an English repository handoff, strict TypeScript checks, stronger transport checks, single-pass Python serialization, and broader regression coverage. It does not implement the proposed milestones above.
