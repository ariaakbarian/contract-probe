import type { Json, Validator, Outcome } from './types.ts';
import { assertJson } from './json.ts';
import { checkResults } from './outcome.ts';

// Structural interface keeps the comparison core independent of a Zod version.
type Schema = { safeParseAsync(input: unknown): Promise<
  { success: true; data: unknown } | { success: false; error: { issues: unknown } }
> };

export function zodAdapter(schema: Schema, name = 'Zod'): Validator {
  return {
    name,
    async validateBatch(inputs) {
      const results: Outcome[] = [];
      for (const input of inputs) {
        assertJson(input);
        const result = await schema.safeParseAsync(input);
        results.push(result.success ? { success: true, value: result.data as Json }
          : { success: false, errors: JSON.parse(JSON.stringify(result.error.issues)) });
      }
      checkResults(results, inputs.length, name);
      return results;
    }
  };
}
