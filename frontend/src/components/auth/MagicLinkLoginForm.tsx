// Passwordless sign-in for existing customer accounts.
// shouldCreateUser is false: this signs into an account an admin already
// provisioned (see CreateUserDialog), it does not self-register a new one.
// The email links to /auth/confirm (supabase/templates/magic_link.html). An
// address with no account gets the same "check your email" answer as one
// with an account, so the form does not reveal which addresses exist.

import { useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/lib/db/supabase';
import { canonicalSiteUrl, emailLinkRedirect, isNoAccountError } from '@/lib/auth/emailLink';

export function MagicLinkLoginForm() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const { error: otpError } = await supabase.auth.signInWithOtp({
        email,
        options: {
          emailRedirectTo: emailLinkRedirect(canonicalSiteUrl(import.meta.env.PUBLIC_SITE_URL, window.location.origin)),
          shouldCreateUser: false,
        },
      });

      if (otpError && !isNoAccountError(otpError)) {
        setError(otpError.message);
        return;
      }

      setSent(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'An error occurred');
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <Alert variant="success">
        <CircleCheck aria-hidden="true" className="size-4" />
        <AlertDescription>
          Check your email for a sign-in link. It only arrives if this address has a portal account.
        </AlertDescription>
      </Alert>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-5">
      {error && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <div className="flex flex-col gap-1.5">
        <Label htmlFor="magic-link-email">Email</Label>
        <Input
          id="magic-link-email"
          type="email"
          placeholder="you@company.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          disabled={loading}
        />
      </div>

      <Button type="submit" size="lg" className="w-full" disabled={loading}>
        {loading ? 'Sending...' : 'Send magic link'}
      </Button>
    </form>
  );
}
