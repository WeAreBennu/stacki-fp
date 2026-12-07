// API keys for the public API (/api/v1). Admins only: GET lists every key
// (never a secret or hash), POST issues one and returns its secret once.

import type { APIRoute } from 'astro';
import { requireRole } from '@/lib/auth/requireRole';
import { createServerClient } from '@/lib/db/supabase';
import { safeApiErrorResponse } from '@/lib/errors/safeApiErrorResponse';
import { json, validationResponse } from '@/lib/companies/companyResponses';
import { issueApiKey } from '@/lib/apiKeys/issueApiKey';
import { cryptoRandomBytes } from '@/lib/apiKeys/keyFormat';
import { supabaseApiKeyStore } from '@/lib/apiKeys/supabaseApiKeyStore';
import { createApiKeySchema } from '@/lib/apiKeys/validation';

export const prerender = false;

export const GET: APIRoute = async ({ locals }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;

  try {
    return json(await supabaseApiKeyStore(createServerClient()).list());
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};

export const POST: APIRoute = async ({ locals, request }) => {
  const user = requireRole(locals, ['admin']);
  if (user instanceof Response) return user;

  const parsed = createApiKeySchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return validationResponse(parsed.error);

  try {
    const store = supabaseApiKeyStore(createServerClient());
    const issued = await issueApiKey({ name: parsed.data.name, actorId: user.id }, { store, randomBytes: cryptoRandomBytes });
    return json(issued, 201);
  } catch (error) {
    return safeApiErrorResponse(error);
  }
};
