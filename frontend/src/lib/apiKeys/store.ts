// The storage the API key rules need, passed in so issueApiKey,
// revokeApiKey and requireApiKey stay free of I/O. The Supabase
// implementation is ./supabaseApiKeyStore.ts.

import type { ApiKey } from './types';

export interface NewApiKey {
  name: string;
  prefix: string;
  key_hash: string;
  created_by: string;
}

export interface ApiKeyAuditEntry {
  actorId: string;
  action: 'INSERT' | 'UPDATE';
  keyId: string;
  old: Record<string, unknown> | null;
  new: Record<string, unknown> | null;
}

export interface ApiKeyStore {
  list: () => Promise<ApiKey[]>;
  find: (id: string) => Promise<ApiKey | null>;
  findByHash: (keyHash: string) => Promise<ApiKey | null>;
  insert: (row: NewApiKey) => Promise<ApiKey>;
  // Sets revoked_at on a key that is not revoked yet; null when there is none.
  revoke: (id: string, at: string) => Promise<ApiKey | null>;
  touch: (id: string, at: string) => Promise<void>;
  audit: (entry: ApiKeyAuditEntry) => Promise<void>;
}
