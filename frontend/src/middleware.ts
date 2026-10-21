// Runs before every page and API route. Resolves the signed-in user from the
// Bearer header (API calls) or the session cookie (page loads) into
// Astro.locals.user, then applies the server-side page guards in
// src/lib/auth/routeAccess.ts. API routes enforce roles via requireRole().

import { defineMiddleware } from 'astro:middleware';
import { resolveUser } from '@/lib/auth/resolveUser';
import { routeAccess } from '@/lib/auth/routeAccess';

export const onRequest = defineMiddleware(async (context, next) => {
  const { user, accountInactive } = await resolveUser(context.request, context.cookies);
  context.locals.user = user;
  context.locals.accountInactive = accountInactive;

  const redirectTo = routeAccess(context.url.pathname, context.locals.user);
  if (redirectTo) return context.redirect(redirectTo);

  return next();
});
