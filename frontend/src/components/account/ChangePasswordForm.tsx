// "Password" on My account (/account): the signed-in user changes their own
// password (current, new, confirm). Shown only to someone who signs in with a
// password; PUT /api/profile/password checks that again, checks the current
// password and the strength rules, and signs out their other sessions.

import { useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormInput } from '@/components/forms/FormInput';
import { authFetch } from '@/lib/db/authFetch';
import { sendJson } from '@/lib/http/sendJson';
import { changePasswordErrors, type ChangePasswordField, type ChangePasswordValues } from '@/lib/validation/newPassword';

const EMPTY: ChangePasswordValues = { current_password: '', new_password: '', confirm_password: '' };

const FIELDS: { name: ChangePasswordField; label: string; autoComplete: string }[] = [
  { name: 'current_password', label: 'Current password', autoComplete: 'current-password' },
  { name: 'new_password', label: 'New password', autoComplete: 'new-password' },
  { name: 'confirm_password', label: 'Confirm new password', autoComplete: 'new-password' },
];

type FieldErrors = Partial<Record<string, string>>;

export function ChangePasswordForm() {
  const [values, setValues] = useState(EMPTY);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setStatus('');
    const clientErrors = changePasswordErrors(values);
    setErrors(clientErrors);
    if (Object.keys(clientErrors).length > 0) return;
    setSaving(true);
    const result = await sendJson('/api/profile/password', 'PUT', values, authFetch);
    setSaving(false);
    if (result.ok) {
      setValues(EMPTY);
      return setStatus('Your password is changed. Your other devices are signed out.');
    }
    const fieldErrors = result.details && !result.details.form ? result.details : null;
    if (fieldErrors) setErrors(fieldErrors);
    else setFormError('Could not change your password. Try again.');
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <p className="text-xs text-muted-foreground">
        At least 12 characters, with uppercase, lowercase, a number and a special character.
      </p>
      {FIELDS.map((field) => (
        <FormInput
          key={field.name}
          name={field.name}
          label={field.label}
          type="password"
          required
          autoComplete={field.autoComplete}
          value={values[field.name]}
          error={errors[field.name]}
          onChange={(value) => setValues({ ...values, [field.name]: String(value) })}
        />
      ))}
      <div className="mt-2 flex flex-wrap items-center gap-4">
        <Button type="submit" size="lg" disabled={saving}>
          {saving ? 'Changing...' : 'Change password'}
        </Button>
        <p role="status" aria-live="polite" className="text-sm font-semibold">
          {status}
        </p>
      </div>
    </form>
  );
}
