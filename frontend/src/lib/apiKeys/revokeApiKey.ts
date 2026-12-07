// An admin revokes a key: from then on the guard refuses it. The row stays
// (revoked_at set) for the audit trail. Revoking twice is refused.

import type { ApiKeyStore } from './store';
import type { ApiKey } from './types';

export type RevokeApiKeyResult = { ok: true; key: ApiKey } | { ok: false; reason: 'not_found' | 'already_revoked' };

export async function revokeApiKey(
  { id, actorId }: { id: string; actorId: string },
  { store, now }: { store: ApiKeyStore; now: () => Date },
): Promise<RevokeApiKeyResult> {
  const current = await store.find(id);
  if (!current) return { ok: false, reason: 'not_found' };
  if (current.revoked_at) return { ok: false, reason: 'already_revoked' };

  const key = await store.revoke(id, now().toISOString());
  if (!key) return { ok: false, reason: 'already_revoked' };

  await store.audit({ actorId, action: 'UPDATE', keyId: id, old: { revoked_at: null }, new: { revoked_at: key.revoked_at } });
  return { ok: true, key };
}
