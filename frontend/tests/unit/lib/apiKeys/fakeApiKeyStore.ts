// An in-memory ApiKeyStore for the rule tests.
import { vi } from 'vitest';
import type { ApiKeyStore } from '@/lib/apiKeys/store';
import type { ApiKey } from '@/lib/apiKeys/types';

export const KEY: ApiKey = {
  id: '11111111-1111-4111-8111-111111111111',
  name: 'QP ERP',
  prefix: 'qpk_AAAAAAAA',
  created_by: 'admin-1',
  created_at: '2026-12-01T10:00:00.000Z',
  last_used_at: null,
  revoked_at: null,
};

export function fakeApiKeyStore(keys: ApiKey[] = [], hashes: Record<string, string> = {}) {
  const store = {
    list: vi.fn(async () => keys),
    find: vi.fn(async (id: string) => keys.find((key) => key.id === id) ?? null),
    findByHash: vi.fn(async (hash: string) => keys.find((key) => hashes[key.id] === hash) ?? null),
    insert: vi.fn(async (row: { name: string; prefix: string }) => ({ ...KEY, name: row.name, prefix: row.prefix })),
    revoke: vi.fn(async (id: string, at: string) => {
      const key = keys.find((k) => k.id === id && !k.revoked_at);
      return key ? { ...key, revoked_at: at } : null;
    }),
    touch: vi.fn(async () => undefined),
    audit: vi.fn(async () => undefined),
  } satisfies ApiKeyStore;
  return store;
}
