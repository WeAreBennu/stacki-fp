import { createClient as createSupabaseClient } from '@supabase/supabase-js';
import { validateEnv, getEnvVar } from '@/lib/env/validate';

// Validate environment variables on module load
validateEnv();

function getEnv(key: string): string {
  const value = typeof import.meta !== 'undefined' 
    ? import.meta.env[key] 
    : process.env[key];
  
  if (!value) {
    throw new Error(`Missing environment variable: ${key}`);
  }
  
  return value;
}

export function createClient() {
  const supabaseUrl = getEnv('PUBLIC_SUPABASE_URL');
  const supabaseAnonKey = getEnv('PUBLIC_SUPABASE_ANON_KEY');

  return createSupabaseClient(supabaseUrl, supabaseAnonKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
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
