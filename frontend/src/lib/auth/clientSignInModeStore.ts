// Reads the client sign-in mode from public.auth_settings (server only, service
// role) and caches it per server instance for MODE_CACHE_TTL_MS, so a request
// does not hit the database each time. A mode change therefore reaches the
// app within that window; the Supabase hook reads the table directly.

import { createServerClient } from '@/lib/db/supabase';
import { createModeCache, parseClientSignInMode, type ClientSignInMode } from './clientSignInMode';

export async function loadClientSignInMode(): Promise<ClientSignInMode> {
  const { data, error } = await createServerClient()
    .from('auth_settings')
    .select('client_sign_in_mode')
    .maybeSingle();
  if (error) throw new Error(`Failed to read client sign-in mode: ${error.message}`);
  return parseClientSignInMode(data?.client_sign_in_mode);
}

export const MODE_CACHE_TTL_MS = 30_000;

export const getClientSignInMode = createModeCache({
  load: loadClientSignInMode,
  now: Date.now,
  ttlMs: MODE_CACHE_TTL_MS,
});
