// The one guard of the public API (/api/v1), beside requireRole: the
// request must carry `Authorization: Bearer <key>` with a key that exists
// and is not revoked. Session cookies never count here. Returns the caller,
// or a 401 Response to return at once. Unknown and revoked keys get the
// same "invalid" answer, so a caller learns nothing about which it was.

import { apiError } from '@/lib/publicApi/responses';
import { bearerToken } from './bearerToken';
import { hashApiKey } from './hashApiKey';
import { KEY_PREFIX } from './keyFormat';
import type { ApiKeyStore } from './store';

export interface ApiCaller {
  keyId: string;
  name: string;
}

export type ApiKeyGuardStore = Pick<ApiKeyStore, 'findByHash' | 'touch'>;

const missing = () => apiError(401, 'missing_api_key', 'Send an API key as Authorization: Bearer <key>.');
const invalid = () => apiError(401, 'invalid_api_key', 'The API key is not valid or has been revoked.');

export async function requireApiKey(
  request: Request,
  { store, now }: { store: ApiKeyGuardStore; now: () => Date },
): Promise<ApiCaller | Response> {
  const secret = bearerToken(request.headers.get('authorization'));
  if (!secret) return missing();
  if (!secret.startsWith(KEY_PREFIX)) return invalid();

  const key = await store.findByHash(await hashApiKey(secret));
  if (!key || key.revoked_at) return invalid();

  // Last use is a hint for admins; failing to record it never blocks a read.
  await store.touch(key.id, now().toISOString()).catch(() => undefined);
  return { keyId: key.id, name: key.name };
}
