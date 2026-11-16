// "Complete your account" (/auth/signup). Reached only by a signed-in user
// who must finish it first (enforced server-side by routeAccess): a client
// whose profile is incomplete, or anyone whose password an admin set. There
// is no public signup. Saves first/last name, company and job title, and,
// after an admin set the password, the user's own new password.

import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormInput } from '@/components/forms/FormInput';
import { authFetch } from '@/lib/db/authFetch';
import { accountProfileSchema } from '@/lib/validation/accountProfile';
import { newPasswordErrors, type NewPasswordField } from '@/lib/validation/newPassword';

type Field = 'first_name' | 'last_name' | 'company_name' | 'job_title';
type Values = Record<Field, string>;
type Passwords = Record<NewPasswordField, string>;
type Errors = Partial<Record<Field | NewPasswordField, string>>;

const FIELDS: { name: Field; label: string; required: boolean; autoComplete: string }[] = [
  { name: 'first_name', label: 'First name', required: true, autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', required: true, autoComplete: 'family-name' },
  { name: 'company_name', label: 'Company', required: true, autoComplete: 'organization' },
  { name: 'job_title', label: 'Job title', required: false, autoComplete: 'organization-title' },
];

const PASSWORD_FIELDS: { name: NewPasswordField; label: string }[] = [
  { name: 'new_password', label: 'New password' },
  { name: 'confirm_password', label: 'Confirm new password' },
];

const fieldErrors = (issues: { path: PropertyKey[]; message: string }[]): Errors =>
  Object.fromEntries(issues.map((issue) => [issue.path[0], issue.message]));

export function CompleteAccountForm() {
  const [email, setEmail] = useState<string | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [values, setValues] = useState<Values>({ first_name: '', last_name: '', company_name: '', job_title: '' });
  const [passwords, setPasswords] = useState<Passwords>({ new_password: '', confirm_password: '' });
  const [errors, setErrors] = useState<Errors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authFetch('/api/profile').then(async (response) => {
      if (!response.ok) return setFormError('Could not load your account. Refresh the page to try again.');
      const data = await response.json();
      setEmail(data.email);
      setMustChangePassword(data.mustChangePassword === true);
      setValues((current) => {
        const next = { ...current };
        for (const { name } of FIELDS) next[name] = data[name] ?? '';
        return next;
      });
    });
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = accountProfileSchema.safeParse(values);
    const passwordErrors = mustChangePassword ? newPasswordErrors(passwords.new_password, passwords.confirm_password) : {};
    const clientErrors = { ...(parsed.success ? {} : fieldErrors(parsed.error.issues)), ...passwordErrors };
    if (!parsed.success || Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }
    setErrors({});
    setSaving(true);

    const body = mustChangePassword ? { ...parsed.data, new_password: passwords.new_password } : parsed.data;
    const response = await authFetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const reply = await response.json();
    if (response.ok) {
      window.location.href = reply.home ?? '/forms';
      return;
    }
    if (reply.details) setErrors(reply.details);
    else setFormError('Could not save your account. Try again.');
    setSaving(false);
  };

  const renderField = (field: (typeof FIELDS)[number]) => (
    <FormInput
      key={field.name}
      name={field.name}
      label={field.label}
      required={field.required}
      autoComplete={field.autoComplete}
      value={values[field.name]}
      error={errors[field.name]}
      onChange={(value) => setValues({ ...values, [field.name]: String(value) })}
    />
  );

  const renderPasswordField = (field: (typeof PASSWORD_FIELDS)[number]) => (
    <FormInput
      key={field.name}
      name={field.name}
      label={field.label}
      type="password"
      required
      autoComplete="new-password"
      value={passwords[field.name]}
      error={errors[field.name]}
      onChange={(value) => setPasswords({ ...passwords, [field.name]: String(value) })}
    />
  );

  if (email === null && !formError) {
    return <p className="text-sm text-muted-foreground">Loading your account...</p>;
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      {formError && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      {email && (
        <p className="text-sm">
          Signed in as <span className="font-mono">{email}</span>
        </p>
      )}
      {/* First and last name side by side from sm, then company and job title. */}
      <div className="grid gap-4 sm:grid-cols-2">{FIELDS.slice(0, 2).map(renderField)}</div>
      {FIELDS.slice(2).map(renderField)}
      {mustChangePassword && (
        <fieldset className="flex flex-col gap-4">
          <legend className="text-sm font-semibold">Choose your new password</legend>
          <p className="text-xs text-muted-foreground">
            Replace the temporary password you were given. At least 12 characters, with uppercase, lowercase, a number
            and a special character.
          </p>
          {PASSWORD_FIELDS.map(renderPasswordField)}
        </fieldset>
      )}
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={saving}>
        {saving ? 'Saving...' : 'Save and continue'}
      </Button>
    </form>
  );
}
