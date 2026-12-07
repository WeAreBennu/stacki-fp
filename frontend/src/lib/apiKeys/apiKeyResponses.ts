// The HTTP replies of the admin API key routes (/api/api-keys*), in the
// same shape as the other admin APIs.

import { json } from '@/lib/companies/companyResponses';
import type { RevokeApiKeyResult } from './revokeApiKey';

export const KEY_NOT_FOUND_MESSAGE = 'API key not found';
export const ALREADY_REVOKED_MESSAGE = 'This API key is already revoked';

export function revokeApiKeyResponse(result: RevokeApiKeyResult): Response {
  if (result.ok) return json(result.key);
  return result.reason === 'not_found'
    ? json({ error: KEY_NOT_FOUND_MESSAGE }, 404)
    : json({ error: ALREADY_REVOKED_MESSAGE }, 409);
}
