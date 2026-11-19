// "Forgot your password?" (/auth/forgot-password). Posts the email to
// /api/auth/password-reset, which answers the same neutral message whether or
// not the address has an account (src/lib/auth/forgotPassword.ts). Only a
// network failure is shown as an error: it says nothing about the address.

import { useState } from 'react';
import { CircleAlert, CircleCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormInput } from '@/components/forms/FormInput';
import { forgotPasswordSchema, RESET_REQUESTED_MESSAGE } from '@/lib/auth/forgotPassword';
import { sendJson } from '@/lib/http/sendJson';

const SEND_FAILED_MESSAGE = 'Could not send the request. Check your connection and try again.';

export function ForgotPasswordForm() {
  const [email, setEmail] = useState('');
  const [error, setError] = useState<string | undefined>();
  const [formError, setFormError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const parsed = forgotPasswordSchema.safeParse({ email });
    if (!parsed.success) return setError(parsed.error.issues[0].message);
    setError(undefined);
    setSending(true);
    const result = await sendJson('/api/auth/password-reset', 'POST', parsed.data, (url, init) => fetch(url, init));
    setSending(false);
    if (result.ok) return setSent(true);
    if (result.details?.email) return setError(result.details.email);
    setFormError(SEND_FAILED_MESSAGE);
  };

  return (
    <div className="flex flex-col gap-5">
      <div aria-live="polite">
        {sent && (
          <Alert variant="success">
            <CircleCheck aria-hidden="true" className="size-4" />
            <AlertDescription>{RESET_REQUESTED_MESSAGE}</AlertDescription>
          </Alert>
        )}
      </div>
      {!sent && (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          {formError && (
            <Alert role="alert" variant="destructive">
              <CircleAlert aria-hidden="true" className="size-4" />
              <AlertDescription>{formError}</AlertDescription>
            </Alert>
          )}
          <FormInput name="email" label="Email" type="email" required autoComplete="email" value={email} error={error} onChange={(value) => setEmail(String(value))} />
          <Button type="submit" size="lg" className="w-full" disabled={sending}>
            {sending ? 'Sending...' : 'Send reset link'}
          </Button>
        </form>
      )}
      <a href="/auth/login" className="text-center text-sm font-semibold underline underline-offset-4">
        Back to sign in
      </a>
    </div>
  );
}
