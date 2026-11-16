// Passwordless sign-in for existing customer accounts.
// shouldCreateUser is false: this signs into an account an admin already
// provisioned (see CreateUserDialog), it does not self-register a new one.
// The email links to /auth/confirm (supabase/templates/magic_link.html).
// Every answer except a network or server error reads the same ("if that
// email has an account, a link is on its way"), so the form does not reveal
// which addresses exist: see revealsMagicLinkError.

import { useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/lib/db/supabase';
import { canonicalSiteUrl, emailLinkRedirect, revealsMagicLinkError } from '@/lib/auth/emailLink';

export const MAGIC_LINK_SENT_MESSAGE = 'If that email has an account, a link is on its way.';
const SEND_FAILED_MESSAGE = 'Could not send the link. Check your connection and try again.';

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

      if (otpError && revealsMagicLinkError(otpError)) {
        setError(SEND_FAILED_MESSAGE);
        return;
      }

      setSent(true);
    } catch {
      setError(SEND_FAILED_MESSAGE);
    } finally {
      setLoading(false);
    }
  };

  if (sent) {
    return (
      <Alert variant="success">
        <CircleCheck aria-hidden="true" className="size-4" />
        <AlertDescription>{MAGIC_LINK_SENT_MESSAGE}</AlertDescription>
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
