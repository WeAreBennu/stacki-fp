// "Forgot your password?" (/auth/forgot-password -> POST /api/auth/password-reset).
// The answer never says whether an address has an account: the route returns
// RESET_REQUESTED_MESSAGE for every well-formed email, also when the address
// is unknown, may not use a password, or GoTrue refused (rate limit, outage).
// Failures are logged server side, without the address.
//
// Only someone who signs in with a password gets the email (staff always,
// clients in `password` mode): a client in `email_link` mode has no password
// to reset. That is decided here on the server, not in the form. GoTrue's own
// limits (one email per address per minute, an hourly cap) rate-limit it.
// The email's link lands on /auth/confirm with type=recovery (./emailLink.ts).

import { z } from 'zod';
import type { UserRole } from '@/lib/users/types';
import { signInModeFor, usesPassword, type ClientSignInMode } from './clientSignInMode';

export const RESET_REQUESTED_MESSAGE = 'If that email has an account, a reset link is on its way.';

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().min(1, 'Enter your email').max(255, 'Email must be less than 255 characters').email('Enter a valid email'),
});

export interface ResetAccount {
  role: UserRole;
  is_active: boolean;
}

export function canResetPassword(account: ResetAccount | null, mode: ClientSignInMode): boolean {
  return account !== null && account.is_active && usesPassword(account.role, mode);
}

export interface ForgotPasswordDeps {
  findAccount: (email: string) => Promise<ResetAccount | null>;
  loadMode: () => Promise<ClientSignInMode>;
  // Throws when GoTrue refuses or cannot be reached.
  sendResetEmail: (email: string) => Promise<void>;
  logError: (message: string, context: Record<string, unknown>) => void;
}

const reasonOf = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Sends the reset email when the account may have one. Never throws: the
// caller answers the same either way.
export async function requestPasswordReset(email: string, deps: ForgotPasswordDeps): Promise<void> {
  try {
    const account = await deps.findAccount(email);
    const mode = account ? await signInModeFor(account.role, deps.loadMode) : 'password';
    if (canResetPassword(account, mode)) await deps.sendResetEmail(email);
  } catch (error) {
    deps.logError('Password reset request failed', { reason: reasonOf(error) });
  }
}
