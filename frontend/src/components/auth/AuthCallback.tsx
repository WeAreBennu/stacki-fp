// Lands the magic-link click. supabase-js auto-exchanges the URL's token
// during client init (detectSessionInUrl: true); getSession() here waits
// for that to settle before we act on the result.

import { useState, useEffect } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/lib/db/supabase';
import { authFetch } from '@/lib/db/authFetch';

export function AuthCallback() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setError('Sign-in link is invalid or expired.');
        return;
      }

      const response = await authFetch('/api/auth/me');
      if (!response.ok) {
        setError('Could not verify your account.');
        return;
      }

      const me = await response.json();
      window.location.href = me.role === 'client' ? '/forms/demo' : '/admin/users';
    })();
  }, []);

  if (error) {
    return (
      <Alert className="bg-red-50 border-red-200 text-red-900">
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return <div className="text-center text-muted-foreground">Signing you in...</div>;
}
