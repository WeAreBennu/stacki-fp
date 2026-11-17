// Runs before every page and API route. Resolves the signed-in user from the
// Bearer header (API calls) or the session cookie (page loads) into
// Astro.locals.user, then applies the server-side page guards in
// src/lib/auth/routeAccess.ts. API routes enforce roles via requireRole().

import { defineMiddleware } from 'astro:middleware';
import { resolveUser } from '@/lib/auth/resolveUser';
import { routeAccess } from '@/lib/auth/routeAccess';
import { PASSWORD_NOT_ALLOWED } from '@/lib/auth/signInRefusal';

export const onRequest = defineMiddleware(async (context, next) => {
  const { user, accountInactive, passwordBlocked } = await resolveUser(context.request, context.cookies);
  context.locals.user = user;
  context.locals.accountInactive = accountInactive;
  context.locals.passwordBlocked = passwordBlocked;

  const redirectTo = routeAccess(context.url.pathname, context.locals.user);
  if (redirectTo) {
    const blocked = passwordBlocked && redirectTo === '/auth/login';
    return context.redirect(blocked ? `${redirectTo}?reason=${PASSWORD_NOT_ALLOWED}` : redirectTo);
  }

  return next();
});
