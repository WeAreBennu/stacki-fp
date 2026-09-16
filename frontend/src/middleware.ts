// Populates Astro.locals.user for every request by verifying the
// Supabase access token sent as `Authorization: Bearer <token>`.
// API routes read locals.user directly, or via requireRole().

import { defineMiddleware } from 'astro:middleware';
import { createServerClient } from '@/lib/db/supabase';
import { getUser } from '@/lib/users/userService';

export const onRequest = defineMiddleware(async (context, next) => {
  context.locals.user = null;

  const authHeader = context.request.headers.get('authorization');
  const token = authHeader?.match(/^Bearer (.+)$/i)?.[1];

  if (token) {
    try {
      const supabase = createServerClient();
      const { data, error } = await supabase.auth.getUser(token);

      if (!error && data.user) {
        const profile = await getUser(data.user.id);
        if (profile && profile.is_active) {
          context.locals.user = {
            id: profile.id,
            email: profile.email,
            role: profile.role,
          };
        }
      }
    } catch {
      // Invalid/expired token: locals.user stays null, routes reject as unauthenticated.
    }
  }

  return next();
});
