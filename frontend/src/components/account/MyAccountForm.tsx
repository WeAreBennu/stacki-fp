// My account (/account): any signed-in user with a finished account edits
// their own names and job title here, and stays on the page. Email, role
// and company are shown but are managed by QP: accountProfileSchema rejects
// them on the server too.

import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { authFetch } from '@/lib/db/authFetch';
import { accountProfileSchema } from '@/lib/validation/accountProfile';
import { accountValues, issueErrors, type AccountValues, type FieldErrors } from '@/lib/users/accountForm';
import { saveOwnAccount } from '@/lib/users/saveOwnAccount';
import { AccountDetailsFields } from './AccountDetailsFields';
import { ManagedDetails } from './ManagedDetails';

interface MyAccountFormProps {
  email: string;
  roleLabel: string;
}

export function MyAccountForm({ email, roleLabel }: MyAccountFormProps) {
  const [values, setValues] = useState<AccountValues | null>(null);
  const [company, setCompany] = useState<string | null | undefined>(undefined);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authFetch('/api/profile').then(async (response) => {
      if (!response.ok) return setFormError('Could not load your account. Refresh the page to try again.');
      const data = await response.json();
      setValues(accountValues(data));
      setCompany(data.company ?? null);
    });
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setStatus('');
    const parsed = accountProfileSchema.safeParse(values);
    if (!parsed.success) return setErrors(issueErrors(parsed.error.issues));
    setErrors({});
    setSaving(true);
    const result = await saveOwnAccount(parsed.data, authFetch);
    setSaving(false);
    if (result.ok) {
      setValues(accountValues(result.reply));
      setStatus('Your changes are saved.');
    } else if (result.details) setErrors(result.details);
    else setFormError('Could not save your changes. Try again.');
  };

  return (
    <div className="flex flex-col gap-4">
      {formError && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      <ManagedDetails email={email} roleLabel={roleLabel} company={company} />
      {values === null && !formError && <p className="text-sm text-muted-foreground">Loading your account...</p>}
      {values && (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          <AccountDetailsFields values={values} errors={errors} onChange={(name, value) => setValues({ ...values, [name]: value })} />
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? 'Saving...' : 'Save changes'}
            </Button>
            <p role="status" aria-live="polite" className="text-sm font-semibold">
              {status}
            </p>
          </div>
        </form>
      )}
    </div>
  );
}
