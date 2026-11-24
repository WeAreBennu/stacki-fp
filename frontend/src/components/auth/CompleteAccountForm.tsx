// "Complete your account" (/auth/signup). Reached only by a signed-in user
// who must finish it first (enforced server-side by routeAccess): a client
// whose profile is incomplete, or anyone whose password an admin set. There
// is no public signup. Shows the company the admin set (#198), saves
// first/last name and job title, and, after an admin set the password, the
// user's own new password.

import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormInput } from '@/components/forms/FormInput';
import { AccountDetailsFields } from '@/components/account/AccountDetailsFields';
import { authFetch } from '@/lib/db/authFetch';
import { accountProfileSchema } from '@/lib/validation/accountProfile';
import { newPasswordErrors, type NewPasswordField } from '@/lib/validation/newPassword';
import { accountValues, EMPTY_ACCOUNT_VALUES, issueErrors, type AccountValues, type FieldErrors } from '@/lib/users/accountForm';
import { saveOwnAccount } from '@/lib/users/saveOwnAccount';

type Passwords = Record<NewPasswordField, string>;

const PASSWORD_FIELDS: { name: NewPasswordField; label: string }[] = [
  { name: 'new_password', label: 'New password' },
  { name: 'confirm_password', label: 'Confirm new password' },
];

export function CompleteAccountForm() {
  const [email, setEmail] = useState<string | null>(null);
  const [company, setCompany] = useState<string | null>(null);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [values, setValues] = useState<AccountValues>(EMPTY_ACCOUNT_VALUES);
  const [passwords, setPasswords] = useState<Passwords>({ new_password: '', confirm_password: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authFetch('/api/profile').then(async (response) => {
      if (!response.ok) return setFormError('Could not load your account. Refresh the page to try again.');
      const data = await response.json();
      setEmail(data.email);
      setCompany(data.company ?? null);
      setMustChangePassword(data.mustChangePassword === true);
      setValues(accountValues(data));
    });
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const parsed = accountProfileSchema.safeParse(values);
    const passwordErrors = mustChangePassword ? newPasswordErrors(passwords.new_password, passwords.confirm_password) : {};
    const clientErrors = { ...(parsed.success ? {} : issueErrors(parsed.error.issues)), ...passwordErrors };
    if (!parsed.success || Object.keys(clientErrors).length > 0) {
      setErrors(clientErrors);
      return;
    }
    setErrors({});
    setSaving(true);

    const body = mustChangePassword ? { ...parsed.data, new_password: passwords.new_password } : parsed.data;
    const result = await saveOwnAccount(body, authFetch);
    if (result.ok) {
      window.location.href = (result.reply.home as string | undefined) ?? '/forms';
      return;
    }
    if (result.details) setErrors(result.details);
    else setFormError('Could not save your account. Try again.');
    setSaving(false);
  };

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
          {company && <> for {company}</>}
        </p>
      )}
      <AccountDetailsFields values={values} errors={errors} onChange={(name, value) => setValues({ ...values, [name]: value })} />
      {mustChangePassword && (
        <fieldset className="flex flex-col gap-4">
          <legend className="text-sm font-semibold">Choose your new password</legend>
          <p className="text-xs text-muted-foreground">
            Replace your temporary or forgotten password. At least 12 characters, with uppercase, lowercase, a number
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
