// Pure parts of scripts/bootstrap-admin.ts: argument parsing, input checks and
// the decision of what to do given what already exists.

import { flagValue, hasFlag } from './supabaseTarget.ts';

export const MIN_PASSWORD_LENGTH = 12;

export interface BootstrapOptions {
  email: string;
  /** Undefined only with --promote-existing, which never sets a password. */
  password: string | undefined;
  promoteExisting: boolean;
}

type Env = Readonly<Record<string, string | undefined>>;

/**
 * `--email`/`BOOTSTRAP_ADMIN_EMAIL` and `--password`/`BOOTSTRAP_ADMIN_PASSWORD`.
 * Prefer the env var for the password: argv shows up in process listings and
 * shell history. Throws a message that never contains the password.
 */
export function parseBootstrapArgs(argv: readonly string[], env: Env): BootstrapOptions {
  const email = (flagValue(argv, 'email') ?? env.BOOTSTRAP_ADMIN_EMAIL ?? '').trim().toLowerCase();
  const password = flagValue(argv, 'password') ?? env.BOOTSTRAP_ADMIN_PASSWORD ?? undefined;
  const promoteExisting = hasFlag(argv, 'promote-existing');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('Pass the admin email with --email <email> or BOOTSTRAP_ADMIN_EMAIL.');
  }
  if (!promoteExisting) {
    if (!password) throw new Error('Set BOOTSTRAP_ADMIN_PASSWORD (or pass --password) to a temporary password.');
    if (password.length < MIN_PASSWORD_LENGTH) {
      throw new Error(`The temporary password must be at least ${MIN_PASSWORD_LENGTH} characters.`);
    }
  }
  return { email, password: password || undefined, promoteExisting };
}

export type BootstrapPlan =
  | 'create-user-and-profile'
  | 'promote-profile'
  | 'create-profile-for-existing-user'
  | 'refuse-profile-exists'
  | 'refuse-user-exists';

interface Existing {
  authUserId: string | null;
  profileId: string | null;
  promoteExisting: boolean;
}

export function planBootstrap({ authUserId, profileId, promoteExisting }: Existing): BootstrapPlan {
  if (profileId) return promoteExisting ? 'promote-profile' : 'refuse-profile-exists';
  if (authUserId) return promoteExisting ? 'create-profile-for-existing-user' : 'refuse-user-exists';
  return 'create-user-and-profile';
}

// The bootstrap admin's profile row. must_change_password: the admin signs in
// with the temporary password once, then has to choose their own
// (/auth/signup) before anything else.
export function adminProfileRow(id: string, email: string) {
  return { id, email, role: 'admin', is_active: true, must_change_password: true } as const;
}
