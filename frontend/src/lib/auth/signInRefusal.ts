// Why a sign-in was refused, shared by the server (`/api/auth/me`, the
// middleware, `/auth/confirm`) and the login page. The login page shows the
// message for a `?reason=` code; any other value shows nothing.

export const PASSWORD_NOT_ALLOWED = 'password_not_allowed';
export const LINK_INVALID = 'link_invalid';
export const ACCOUNT_DEACTIVATED = 'account_deactivated';
export const NO_ACCOUNT = 'no_account';

export type LoginRefusal = typeof PASSWORD_NOT_ALLOWED | typeof LINK_INVALID | typeof ACCOUNT_DEACTIVATED | typeof NO_ACCOUNT;

export const CLIENT_LINK_ONLY_MESSAGE = 'Clients sign in with the email link.';

const messageByReason = new Map<string, string>([
  [PASSWORD_NOT_ALLOWED, CLIENT_LINK_ONLY_MESSAGE],
  [LINK_INVALID, 'This sign-in link is invalid, expired or already used. Request a new one below.'],
  [ACCOUNT_DEACTIVATED, 'This account is deactivated'],
  [NO_ACCOUNT, 'This account is not set up yet. Contact your QP program manager.'],
]);

export function loginRefusalMessage(reason: string | null): string | null {
  return (reason && messageByReason.get(reason)) || null;
}

export function loginPathFor(reason: LoginRefusal): string {
  return `/auth/login?reason=${reason}`;
}
