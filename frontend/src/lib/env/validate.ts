// Environment variable validation utilities

interface GetEnvVarOptions {
  required?: boolean;
  fallback?: string;
}

const REQUIRED_ENV_VARS = [
  'PUBLIC_SUPABASE_URL',
  'PUBLIC_SUPABASE_ANON_KEY',
] as const;

export function getEnvVar(key: string, options?: GetEnvVarOptions): string {
  const value = process.env[key];
  
  if (!value && options?.required) {
    throw new Error(`Missing required environment variable: ${key}`);
  }
  
  if (!value && options?.fallback) {
    return options.fallback;
  }
  
  return value || '';
}

export function validateEnv(): void {
  const missing: string[] = [];
  
  for (const key of REQUIRED_ENV_VARS) {
    if (!process.env[key]) {
      missing.push(key);
    }
  }
  
  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}`
    );
  }
}

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}
