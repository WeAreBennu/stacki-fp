// Password sign-in: for everyone in `password` mode, for QP staff only in
// `email_link` mode. There, a client who gets through Supabase is refused by
// the server (see resolveUser) and signed straight back out. "Forgot your
// password?" leads to /auth/forgot-password.

import { useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/lib/db/supabase';
import { redirectAfterSignIn, type SignInResolution } from '@/lib/auth/redirectAfterSignIn';
import { CLIENT_LINK_ONLY_MESSAGE, PASSWORD_NOT_ALLOWED } from '@/lib/auth/signInRefusal';

const ERROR_ID = 'password-login-error';

function failureMessage(reason: Extract<SignInResolution, { ok: false }>['reason']): string {
  if (reason === 'deactivated') return 'This account is deactivated';
  if (reason === PASSWORD_NOT_ALLOWED) return CLIENT_LINK_ONLY_MESSAGE;
  return 'Could not verify your account. Contact QP if this continues.';
}

export function PasswordLoginForm() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (data.user) {
        // Route by the verified profile (role, account completion); a
        // deactivated account signs straight back out instead.
        const result = await redirectAfterSignIn();
        if (!result.ok) {
          await supabase.auth.signOut({ scope: 'local' });
          setError(failureMessage(result.reason));
          return;
        }
        setSuccess(
          result.destination.startsWith('/forms')
            ? 'Signed in. Opening your build sheets...'
            : 'Signed in. Opening the portal...'
        );
        window.location.href = result.destination;
      }
    } catch (err) {
      setError(err instanceof Error ? err.message
          : 'Could not sign in. Check your connection and try again. If it keeps happening, contact your QP program manager.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5" aria-describedby={error ? ERROR_ID : undefined}>
      {error && (
        <Alert id={ERROR_ID} variant="destructive">
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {success && (
        <Alert variant="success">
          <CircleCheck aria-hidden="true" className="size-4" />
          <AlertDescription>{success}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={loading}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          required
          disabled={loading}
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? 'Signing in...' : 'Sign in'}
      </Button>

      <a href="/auth/forgot-password" className="text-center text-sm font-semibold underline underline-offset-4">
        Forgot your password?
      </a>
    </form>
  );
}
