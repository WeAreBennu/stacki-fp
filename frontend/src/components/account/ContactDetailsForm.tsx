// "Contact details" on My account (/account, #125): the user's own phone and
// a secondary (proxy) contact QP can reach when they are out. A new build
// sheet starts with them in its header. Saved through PUT
// /api/profile/contact, which writes only the caller's row and audits it.

import { useEffect, useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { FormInput } from '@/components/forms/FormInput';
import { authFetch } from '@/lib/db/authFetch';
import { sendJson } from '@/lib/http/sendJson';
import { accountContactSchema } from '@/lib/validation/accountContact';
import { issueErrors, type FieldErrors } from '@/lib/users/accountForm';
import { contactValues, OWN_PHONE_FIELD, SECONDARY_FIELDS, type ContactFieldSpec, type ContactValues } from '@/lib/users/contactForm';

const URL = '/api/profile/contact';

export function ContactDetailsForm() {
  const [values, setValues] = useState<ContactValues | null>(null);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [status, setStatus] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    authFetch(URL).then(async (response) => {
      if (!response.ok) return setFormError('Could not load your contact details. Refresh the page to try again.');
      setValues(contactValues(await response.json()));
    });
  }, []);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    setStatus('');
    const parsed = accountContactSchema.safeParse(values);
    if (!parsed.success) return setErrors(issueErrors(parsed.error.issues));
    setErrors({});
    setSaving(true);
    const result = await sendJson(URL, 'PUT', parsed.data, authFetch);
    setSaving(false);
    if (result.ok) {
      setValues(contactValues(parsed.data));
      setStatus('Your contact details are saved.');
    } else if (result.details) setErrors(result.details);
    else setFormError('Could not save your contact details. Try again.');
  };

  const field = (spec: ContactFieldSpec, current: ContactValues) => (
    <FormInput
      key={spec.name}
      name={spec.name}
      label={spec.label}
      type={spec.type}
      autoComplete={spec.autoComplete}
      value={current[spec.name]}
      error={errors[spec.name]}
      onChange={(value) => setValues({ ...current, [spec.name]: String(value) })}
    />
  );

  return (
    <div className="flex flex-col gap-4">
      {formError && (
        <Alert role="alert" variant="destructive">
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertDescription>{formError}</AlertDescription>
        </Alert>
      )}
      {values === null && !formError && <p className="text-sm text-muted-foreground">Loading your contact details...</p>}
      {values && (
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {field(OWN_PHONE_FIELD, values)}
          <fieldset className="flex flex-col gap-4">
            <legend className="mb-2 text-sm font-semibold">Secondary contact (optional)</legend>
            {SECONDARY_FIELDS.map((spec) => field(spec, values))}
          </fieldset>
          <div className="mt-2 flex flex-wrap items-center gap-4">
            <Button type="submit" size="lg" disabled={saving}>
              {saving ? 'Saving...' : 'Save contact details'}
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
