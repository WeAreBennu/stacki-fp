// The ApiKeyStore of the app: the api_keys table on the service-role client
// (RLS has no policies, so nothing else can read it) and the audit log.

import type { SupabaseClient } from '@supabase/supabase-js';
import { createAuditLogEntry } from '@/lib/audit/auditService';
import type { ApiKeyStore } from './store';
import type { ApiKey } from './types';

type Reply = { data: unknown; error: { message: string } | null };

const COLUMNS = 'id, name, prefix, created_by, created_at, last_used_at, revoked_at';

function rows<T>({ data, error }: Reply, action: string): T {
  if (error) throw new Error(`Failed to ${action}: ${error.message}`);
  return data as T;
}

export function supabaseApiKeyStore(db: SupabaseClient): ApiKeyStore {
  const keys = () => db.from('api_keys');

  return {
    list: async () =>
      rows<ApiKey[]>(await keys().select(COLUMNS).order('created_at', { ascending: false }), 'list API keys'),

    find: async (id) => rows<ApiKey | null>(await keys().select(COLUMNS).eq('id', id).maybeSingle(), 'get API key'),

    findByHash: async (keyHash) =>
      rows<ApiKey | null>(await keys().select(COLUMNS).eq('key_hash', keyHash).maybeSingle(), 'look up API key'),

    insert: async (row) => rows<ApiKey>(await keys().insert(row).select(COLUMNS).single(), 'issue API key'),

    revoke: async (id, at) =>
      rows<ApiKey | null>(
        await keys().update({ revoked_at: at }).eq('id', id).is('revoked_at', null).select(COLUMNS).maybeSingle(),
        'revoke API key',
      ),

    async touch(id, at) {
      rows(await keys().update({ last_used_at: at }).eq('id', id), 'record API key use');
    },

    audit: ({ actorId, action, keyId, old, new: next }) =>
      createAuditLogEntry({
        user_id: actorId,
        action,
        resource_type: 'api_key',
        resource_id: keyId,
        old_data: old,
        new_data: next,
      }),
  };
}
