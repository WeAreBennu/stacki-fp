// "Complete your account" (/auth/signup). Reached only by a signed-in client
// whose profile is incomplete (enforced server-side by routeAccess); there
// is no public signup. Saves first/last name, company and job title.

import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormInput } from '@/components/forms/FormInput';
import { authFetch } from '@/lib/db/authFetch';
import { accountProfileSchema } from '@/lib/validation/accountProfile';

type Field = 'first_name' | 'last_name' | 'company_name' | 'job_title';
type Values = Record<Field, string>;

const FIELDS: { name: Field; label: string; required: boolean; autoComplete: string }[] = [
  { name: 'first_name', label: 'First name', required: true, autoComplete: 'given-name' },
  { name: 'last_name', label: 'Last name', required: true, autoComplete: 'family-name' },
  { name: 'company_name', label: 'Company', required: true, autoComplete: 'organization' },
  { name: 'job_title', label: 'Job title', required: false, autoComplete: 'organization-title' },
];

export function CompleteAccountForm() {
  const [email, setEmail] = useState<string | null>(null);
  const [values, setValues] = useState<Values>({ first_name: '', last_name: '', company_name: '', job_title: '' });
  const [errors, setErrors] = useState<Partial<Record<Field, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authFetch('/api/profile').then(async (response) => {
      if (!response.ok) return setFormError('Could not load your account. Refresh the page to try again.');
      const data = await response.json();
      setEmail(data.email);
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
    if (!parsed.success) {
      setErrors(Object.fromEntries(parsed.error.issues.map((issue) => [issue.path[0], issue.message])));
      return;
    }
    setErrors({});
    setSaving(true);

    const response = await authFetch('/api/profile', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(parsed.data),
    });
    if (response.ok) {
      window.location.href = '/forms';
      return;
    }
    const body = await response.json();
    if (body.details) setErrors(body.details);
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
      <Button type="submit" size="lg" className="mt-2 w-full" disabled={saving}>
        {saving ? 'Saving...' : 'Save and continue'}
      </Button>
    </form>
  );
}
