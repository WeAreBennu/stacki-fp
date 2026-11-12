// Which sign-in methods produced a Supabase access token, read from its `amr`
// (authentication methods references) claim.
//
// Assumed shape, as GoTrue issues it: `amr: [{ method: 'password', timestamp }]`
// (`otp` for a magic link, `oauth`, `totp`, ...). Plain strings are accepted
// too. Call this only on a token the server has already verified with
// `auth.getUser()`: it decodes the payload, it does not check the signature.
// An unreadable token or a missing claim yields no methods.

function decodePayload(token: string): unknown {
  const payload = token.split('.')[1];
  if (!payload) return null;
  try {
    const base64 = payload.replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(base64));
  } catch {
    return null;
  }
}

function methodName(entry: unknown): string | null {
  if (typeof entry === 'string') return entry;
  const method = (entry as { method?: unknown } | null)?.method;
  return typeof method === 'string' ? method : null;
}

export function signInMethods(accessToken: string): string[] {
  const amr = (decodePayload(accessToken) as { amr?: unknown } | null)?.amr;
  if (!Array.isArray(amr)) return [];
  return amr.map(methodName).filter((method): method is string => method !== null);
}

export function usedPassword(accessToken: string): boolean {
  return signInMethods(accessToken).includes('password');
}
