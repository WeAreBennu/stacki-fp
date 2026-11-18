// Environment variable validation utilities

interface GetEnvVarOptions {
  required?: boolean;
  fallback?: string;
}

const REQUIRED_ENV_VARS = [
  'PUBLIC_SUPABASE_URL',
  'PUBLIC_SUPABASE_ANON_KEY',
] as const;

type EnvSource = Readonly<Record<string, string | boolean | undefined>>;

// The first source holding a non-empty string for key wins.
export function readEnv(key: string, sources: readonly (EnvSource | undefined)[]): string | undefined {
  return sources
    .map((source) => source?.[key])
    .find((value): value is string => typeof value === 'string' && value !== '');
}

// Two places hold configuration, and a key can live in either:
// - import.meta.env: in a production build Vite replaces it with a fixed
//   object of the PUBLIC_* values present when `astro build` ran. Secrets are
//   never in it, so they cannot leak into the bundle.
// - process.env: on the Cloudflare Worker, the nodejs_compat flag
//   (frontend/wrangler.jsonc) fills it with the Worker's vars and secrets at
//   runtime, e.g. SUPABASE_SERVICE_ROLE_KEY. Plain Node scripts, where
//   import.meta.env does not exist, read it too.
function getEnvValue(key: string): string | undefined {
  return readEnv(key, [import.meta.env, globalThis.process?.env]);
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
