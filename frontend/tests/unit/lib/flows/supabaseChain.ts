// Chainable Supabase query stub for flow service tests. Every builder method
// returns the chain; awaiting the chain resolves to the given result.
import { vi } from 'vitest';

export function queryChain(result: { data?: unknown; error?: unknown }) {
  const chain: Record<string, unknown> = {};
  for (const method of ['select', 'eq', 'is', 'in', 'order', 'maybeSingle', 'single', 'upsert']) {
    chain[method] = vi.fn(() => chain);
  }
  chain.then = (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
    Promise.resolve({ data: null, error: null, ...result }).then(resolve, reject);
  return chain;
}
