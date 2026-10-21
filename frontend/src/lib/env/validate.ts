// Environment variable validation utilities

interface GetEnvVarOptions {
  required?: boolean;
  fallback?: string;
}

const REQUIRED_ENV_VARS = [
  'PUBLIC_SUPABASE_URL',
  'PUBLIC_SUPABASE_ANON_KEY',
] as const;

function getEnvValue(key: string): string | undefined {
  // The else is a fallback for plain Node scripts, where import.meta.env does
  // not exist. Vite, Astro, Bun and vitest always define it, so tests cannot
  // reach it.
  /* v8 ignore else */
  if (typeof import.meta !== 'undefined' && import.meta.env) {
    return import.meta.env[key];
  } else {
    return process.env[key];
  }
}

export function getEnvVar(key: string, options?: GetEnvVarOptions): string {
  const value = getEnvValue(key);
  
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
    if (!getEnvValue(key)) {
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
  return getEnvValue('NODE_ENV') === 'production';
}
