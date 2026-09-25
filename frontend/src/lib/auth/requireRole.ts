// Shared authorization guard for API routes
// Reads the verified user from Astro.locals (populated by src/middleware.ts)
// and rejects the request if it doesn't meet the role requirement.

import type { APIContext } from 'astro';
import type { UserRole } from '@/lib/users/types';

// The signed-in user resolved by the middleware (src/env.d.ts).
export type AuthorizedUser = NonNullable<App.Locals['user']>;

function jsonError(status: number, error: string): Response {
  return new Response(JSON.stringify({ error }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}

/**
 * Verifies the request is authenticated and, if `allowedRoles` is given,
 * that the user's role is one of them. Returns the authorized user on
 * success, or a Response to return immediately on failure.
 */
export function requireRole(
  locals: APIContext['locals'],
  allowedRoles?: UserRole[]
): AuthorizedUser | Response {
  const user = locals.user;

  if (!user) {
    return jsonError(401, 'Unauthorized');
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return jsonError(403, 'Forbidden: insufficient role');
  }

  return user;
}
