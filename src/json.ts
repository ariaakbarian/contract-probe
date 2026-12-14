import type { Json } from './types.ts';

// Stay in the portable JSON subset. Silent rounding or discarded undefined
// would make a cross-runtime comparison misleading.
export function assertJson(value: unknown, path = '$', seen = new Set<object>()): asserts value is Json {
  if (value === null || typeof value === 'string' || typeof value === 'boolean') return;
  if (typeof value === 'number') {
    if (!Number.isFinite(value) || (Number.isInteger(value) && !Number.isSafeInteger(value))) {
      throw new Error(`${path}: non-finite or unsafe integer is outside the supported JSON subset`);
    }
    return;
  }
  if (typeof value !== 'object') throw new Error(`${path}: expected JSON, got ${typeof value}`);
  if (seen.has(value)) throw new Error(`${path}: cyclic value`);
  seen.add(value);
  try {
    if (Object.getOwnPropertySymbols(value).length) throw new Error(`${path}: symbol keys are unsupported`);
    const descriptors = Object.getOwnPropertyDescriptors(value);
    for (const [key, descriptor] of Object.entries(descriptors)) {
      if (Array.isArray(value) && key === 'length') continue;
      if (!descriptor.enumerable || !('value' in descriptor)) {
        throw new Error(`${path}.${key}: expected an enumerable data property`);
      }
    }
    if (Array.isArray(value)) {
      const keys = Object.keys(value);
      if (keys.length !== value.length || keys.some((key, index) => key !== String(index))) {
        throw new Error(`${path}: expected a dense array without extra properties`);
      }
      for (let i = 0; i < value.length; i++) assertJson(value[i], `${path}[${i}]`, seen);
    } else {
      if (Object.getPrototypeOf(value) !== Object.prototype && Object.getPrototypeOf(value) !== null) {
        throw new Error(`${path}: expected a plain JSON object`);
      }
      for (const [key, item] of Object.entries(value)) assertJson(item, `${path}.${key}`, seen);
    }
  } finally { seen.delete(value); }
}

export function equalJson(a: Json, b: Json): boolean {
  if (a === b) return true;
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) {
    return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => equalJson(v, b[i]));
  }
  const keys = Object.keys(a);
  return keys.length === Object.keys(b).length && keys.every(k => Object.hasOwn(b, k) && equalJson(a[k], b[k]));
}
