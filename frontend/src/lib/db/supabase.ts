import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { createBrowserClient } from '@supabase/ssr';
import { getEnvVar, validateEnv } from '@/lib/env/validate';

// Validate environment variables on module load
validateEnv();

function getEnv(key: string): string {
  const value = getEnvVar(key);

  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  
  return value;
}

// Browser client. @supabase/ssr keeps the session in cookies (SameSite=Lax,
// path /) instead of localStorage, so the middleware can read it on every
// page request and the user stays signed in until they sign out. Email links
// are verified server-side by /auth/confirm, so nothing lands with auth
// parameters in the URL for this client to pick up (detectSessionInUrl off).
export function createClient() {
  const supabaseUrl = getEnv('PUBLIC_SUPABASE_URL');
  const supabaseAnonKey = getEnv('PUBLIC_SUPABASE_ANON_KEY');

  return createBrowserClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
    },
  });
}

export const supabase = createClient();

export function createServerClient() {
  const supabaseUrl = getEnv('PUBLIC_SUPABASE_URL');
  const serviceRoleKey = getEnv('SUPABASE_SERVICE_ROLE_KEY');
  
  return createSupabaseClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
