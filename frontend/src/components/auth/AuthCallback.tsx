// Lands the magic-link click. The browser client exchanges the URL's auth
// code during init (detectSessionInUrl: true, PKCE via @supabase/ssr) and
// stores the session in cookies; getSession() waits for that to settle.
// PKCE means the link only completes in the browser that requested it.

import { useState, useEffect } from 'react';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/lib/db/supabase';
import { redirectAfterSignIn } from '@/lib/auth/redirectAfterSignIn';

export function AuthCallback() {
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setError(
          'Sign-in link is invalid or expired. Open the link in the same browser you requested it from, or request a new one.'
        );
        return;
      }

      const result = await redirectAfterSignIn();
      if (!result.ok) {
        setError('Could not verify your account. Contact QP if this continues.');
        return;
      }

      window.location.href = result.destination;
    })();
  }, []);

  if (error) {
    return (
      <Alert variant="destructive">
        <CircleAlert aria-hidden="true" className="size-4" />
        <AlertDescription>{error}</AlertDescription>
      </Alert>
    );
  }

  return <p role="status" className="text-sm text-muted-foreground">Signing you in...</p>;
}
