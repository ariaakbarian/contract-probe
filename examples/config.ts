import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import { zodAdapter, pythonAdapter } from '../src/index.ts';
import type { CompareOptions } from '../src/index.ts';

const config: CompareOptions = {
  left: zodAdapter(z.object({ enabled: z.coerce.boolean(), count: z.coerce.number().int() })),
  right: pythonAdapter({ schemaPath: fileURLToPath(new URL('./schema.py', import.meta.url)) }),
  cases: [
    { name: 'ordinary values', input: { enabled: true, count: 2 } },
    { name: 'false as text', input: { enabled: 'false', count: '2' } },
    { name: 'zero as text', input: { enabled: '0', count: 2 } },
    { name: 'arbitrary text', input: { enabled: 'hello', count: 2 } },
    { name: 'empty numeric text', input: { enabled: true, count: '' } },
    { name: 'null numeric value', input: { enabled: true, count: null } },
    { name: 'both reject fractional integer', input: { enabled: true, count: 1.5 } },
    { name: 'both strip extra field', input: { enabled: false, count: 3, extra: 'ignored' } }
  ]
};

export default config;
