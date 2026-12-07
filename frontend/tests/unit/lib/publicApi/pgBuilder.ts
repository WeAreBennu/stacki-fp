// A PostgREST builder double for the public API and API key tests: every
// chain method returns the builder, and awaiting it resolves to `result`.
import { vi } from 'vitest';

const METHODS = ['select', 'insert', 'update', 'eq', 'is', 'in', 'gte', 'order', 'range', 'single', 'maybeSingle'];

export function builder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of METHODS) b[m] = vi.fn(() => b);
  b.then = (resolve: (value: unknown) => unknown) => Promise.resolve(result).then(resolve);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

export const ok = (data: unknown, count?: number) => ({ data, error: null, count });
export const failed = (message: string) => ({ data: null, error: { message } });

// A client whose from() hands out the given builders by table name.
export function fakeDb(tables: Record<string, ReturnType<typeof builder>>) {
  const from = vi.fn((table: string) => tables[table]);
  return { db: { from } as never, from };
}
