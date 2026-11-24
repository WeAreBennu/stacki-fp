// A minimal PostgREST builder double: every chain method returns the
// builder, and awaiting it resolves to `result`.
import { vi } from 'vitest';

const METHODS = ['select', 'insert', 'update', 'delete', 'eq', 'in', 'order', 'limit', 'single', 'maybeSingle'];

export function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of METHODS) b[m] = vi.fn(() => b);
  b.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

export const ok = (data: unknown) => ({ data, error: null });
export const failed = (message: string, code = 'XX') => ({ data: null, error: { message, code } });
