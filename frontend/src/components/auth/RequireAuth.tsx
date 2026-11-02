// Client-side route guard, kept as defense in depth. The primary guard is
// server-side (src/middleware.ts + routeAccess, reading the session cookie).
// The page stays on screen while this check runs. A failed check redirects.

import { useState, useEffect } from 'react';
import type { ReactNode } from 'react';
import { supabase } from '@/lib/db/supabase';
import { authFetch } from '@/lib/db/authFetch';
import type { UserRole } from '@/lib/users/types';

interface RequireAuthProps {
  allowedRoles?: UserRole[];
  children: ReactNode;
}

export function RequireAuth({ allowedRoles, children }: RequireAuthProps) {
  const [blocked, setBlocked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const redirect = () => {
      if (!cancelled) setBlocked(true);
      window.location.href = '/auth/login';
    };

    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        redirect();
        return;
      }

      const response = await authFetch('/api/auth/me');
      if (!response.ok) {
        redirect();
        return;
      }

      const me = await response.json();
      if (allowedRoles && !allowedRoles.includes(me.role)) {
        redirect();
      }
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (blocked) return null;

  return <>{children}</>;
}
