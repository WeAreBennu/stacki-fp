// Revokes an API key (admins only). The key row stays, marked revoked, and
// the public API refuses it from the next request on.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { createServerClient } from '@/lib/db/supabase';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { json } from '@/lib/companies/companyResponses';
import { revokeApiKey } from '@/lib/apiKeys/revokeApiKey';
import { revokeApiKeyResponse } from '@/lib/apiKeys/apiKeyResponses';
import { supabaseApiKeyStore } from '@/lib/apiKeys/supabaseApiKeyStore';
import { apiKeyIdSchema } from '@/lib/apiKeys/validation';

export const prerender = false;

export const DELETE: APIRoute = async ({ locals, params }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;

  const id = apiKeyIdSchema.safeParse(params.id);
  if (!id.success) return json({ error: 'Invalid API key ID' }, 400);

  try {
    const store = supabaseApiKeyStore(createServerClient());
    const result = await revokeApiKey({ id: id.data, actorId: user.id }, { store, now: () => new Date() });
    return revokeApiKeyResponse(result);
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
