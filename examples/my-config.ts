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
