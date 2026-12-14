# Changelog

## 0.1.1 - 2026-12-14

- Prepare an independent, fully English repository copy and documentation set.
- Add strict TypeScript checks, pinned development tools, and a complete Python dependency lockfile.
- Preserve corpus and adapter-result snapshots during comparison.
- Reject data properties that JSON transport would silently discard or evaluate.
- Validate adapter configuration, result envelopes, and direct adapter inputs/outputs.
- Serialize accepted Pydantic output once per case.
- Expand regression tests and configure an Ubuntu/Windows CI matrix.
- Add API, semantics, testing, troubleshooting, contribution, and GitHub setup guides.

## 0.1.0 - 2026-12-14

- Implement the initial comparator, Zod/Pydantic adapters, JSON CLI reports, and demonstration contracts.
