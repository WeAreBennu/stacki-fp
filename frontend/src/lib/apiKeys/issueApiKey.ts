// An admin issues a key for a QP system. The secret is returned once and
// only its hash is stored. Audited, never with the secret or its hash.

import { hashApiKey } from './hashApiKey';
import { generateApiKey, type RandomBytes } from './keyFormat';
import type { ApiKeyStore } from './store';
import type { IssuedApiKey } from './types';

export async function issueApiKey(
  { name, actorId }: { name: string; actorId: string },
  { store, randomBytes }: { store: ApiKeyStore; randomBytes: RandomBytes },
): Promise<IssuedApiKey> {
  const { secret, prefix } = generateApiKey(randomBytes);
  const key = await store.insert({ name, prefix, key_hash: await hashApiKey(secret), created_by: actorId });
  await store.audit({ actorId, action: 'INSERT', keyId: key.id, old: null, new: { name, prefix } });
  return { key, secret };
}
