import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import { zodAdapter, pythonAdapter } from '../src/index.ts';
import original from './config.ts';
import type { CompareOptions } from '../src/index.ts';

const config: CompareOptions = {
  cases: original.cases,
  left: zodAdapter(z.object({ enabled: z.boolean(), count: z.number().int() })),
  right: pythonAdapter({ schemaPath: fileURLToPath(new URL('./aligned-schema.py', import.meta.url)) })
};

export default config;
