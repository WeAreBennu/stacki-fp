// Client-side route guard. Our auth is Bearer-token/localStorage based
// (not cookies), so Astro can't check auth during SSR - this runs after
// hydration and redirects if the visitor isn't signed in or lacks the role.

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
  const [authorized, setAuthorized] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const redirect = () => {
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
        return;
      }

      if (!cancelled) setAuthorized(true);
    })();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!authorized) {
    return <div className="p-8 text-center text-muted-foreground">Checking access...</div>;
  }

  return <>{children}</>;
}
