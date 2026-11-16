// Pure helpers shared by the seed and bootstrap scripts: is the Supabase URL a
// local development stack, and which options did the operator pass. No I/O, so
// they can be unit tested (frontend/tests/unit/scripts/).

const LOCAL_HOSTS = new Set(['localhost', '127.0.0.1', '[::1]']);

/** True for localhost, 127.0.0.1, [::1] and *.localhost. An unparseable URL is not local. */
export function isLocalSupabaseUrl(url: string): boolean {
  let host: string;
  try {
    host = new URL(url).hostname.toLowerCase();
  } catch {
    return false;
  }
  return LOCAL_HOSTS.has(host) || host.endsWith('.localhost');
}

/** Value of `--name value` or `--name=value`; undefined when absent or valueless. */
export function flagValue(argv: readonly string[], name: string): string | undefined {
  const flag = `--${name}`;
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    if (arg === flag) {
      const next = argv[i + 1];
      return next !== undefined && !next.startsWith('--') ? next : undefined;
    }
    if (arg.startsWith(`${flag}=`)) return arg.slice(flag.length + 1) || undefined;
  }
  return undefined;
}

export function hasFlag(argv: readonly string[], name: string): boolean {
  return argv.some(arg => arg === `--${name}`);
}

export const LOCAL_QA_CREATOR_EMAIL = 'dev1@qp.local';

interface CreatorInput {
  url: string;
  argv: readonly string[];
  env: Readonly<Record<string, string | undefined>>;
}

/**
 * Who owns the seeded flow and module rows. `--creator` wins over
 * SEED_CREATOR_EMAIL. Only a local target falls back to the QA developer;
 * anywhere else the operator must name a real admin or developer.
 */
export function resolveCreatorEmail({ url, argv, env }: CreatorInput): string {
  const given = (flagValue(argv, 'creator') ?? env.SEED_CREATOR_EMAIL ?? '').trim().toLowerCase();
  if (given) return given;
  if (isLocalSupabaseUrl(url)) return LOCAL_QA_CREATOR_EMAIL;
  throw new Error(
    `Refusing to guess the creator for ${url}: it is not a local Supabase. ` +
      'Pass --creator <email> or set SEED_CREATOR_EMAIL to an existing admin or developer profile.',
  );
}

export const CREATOR_ROLES: readonly string[] = ['admin', 'developer'];

export function isCreatorRole(role: unknown): boolean {
  return typeof role === 'string' && CREATOR_ROLES.includes(role);
}

/** Throws unless the URL is local or `--allow-remote` was passed. Says why. */
export function assertLocalOrAllowed(script: string, url: string, argv: readonly string[]): void {
  if (isLocalSupabaseUrl(url) || hasFlag(argv, 'allow-remote')) return;
  throw new Error(
    `${script} creates throwaway QA/test data with well-known passwords and must not run against ` +
      `${url}, which is not a local Supabase. Pass --allow-remote only for a disposable staging project, never production.`,
  );
}
