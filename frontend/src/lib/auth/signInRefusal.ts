// Why a verified session is refused, shared by the server (`/api/auth/me`,
// middleware) and the sign-in forms.

export const PASSWORD_NOT_ALLOWED = 'password_not_allowed';
export const CLIENT_LINK_ONLY_MESSAGE = 'Clients sign in with the email link.';

export function loginRefusalMessage(reason: string | null): string | null {
  return reason === PASSWORD_NOT_ALLOWED ? CLIENT_LINK_ONLY_MESSAGE : null;
}
