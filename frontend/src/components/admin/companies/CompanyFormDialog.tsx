// Adds a company, or edits one (#198). Every field is checked before
// sending; on edit only the changed fields go. A name another company has
// is refused by the server and shown on the name field. The dialog traps
// focus, closes on Escape (not while saving) and returns focus.

import { useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import { authFetch } from '@/lib/db/authFetch';
import type { FieldErrors } from '@/lib/users/accountForm';
import { companyFormChanges, companyFormInput, companyFormValues } from '@/lib/companies/companyForm';
import { createCompanyRequest, updateCompanyRequest } from '@/lib/companies/companyRequests';
import type { Company } from '@/lib/companies/types';
import { alertDestructive, dialogFooter, dialogHeader, dialogTitle, outlineButton, primaryButton } from '../adminStyles';
import { CompanyFormFields } from './CompanyFormFields';

interface CompanyFormDialogProps {
  // The company to edit; null adds a new one.
  company: Company | null;
  onCancel: () => void;
  onSaved: (company: Company) => void;
}

function saveCompany(company: Company | null, values: ReturnType<typeof companyFormValues>) {
  if (!company) {
    const checked = companyFormInput(values);
    return checked.ok ? createCompanyRequest(authFetch, checked.data) : checked;
  }
  const checked = companyFormChanges(company, values);
  if (!checked.ok) return checked;
  if (Object.keys(checked.data).length === 0) return { ok: true as const, data: company };
  return updateCompanyRequest(authFetch, company.id, checked.data);
}

export function CompanyFormDialog({ company, onCancel, onSaved }: CompanyFormDialogProps) {
  const [values, setValues] = useState(() => companyFormValues(company));
  const [errors, setErrors] = useState<FieldErrors>({});
  const [message, setMessage] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const title = company ? 'Edit company' : 'Add company';

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setMessage(null);
    setSaving(true);
    const result = await saveCompany(company, values);
    setSaving(false);
    if (result.ok) return onSaved(result.data);
    setErrors(result.errors);
    if ('message' in result) setMessage(result.message);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>Companies · {company ? 'Edit' : 'New'}</p>
          <DialogTitle className={dialogTitle}>{title}</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          Only the name is required. Changes never alter build sheets already started or submitted.
        </DialogDescription>
        {message && (
          <div role="alert" className={alertDestructive}>
            <CircleAlert aria-hidden="true" />
            <span className="min-w-0 flex-1">{message}</span>
          </div>
        )}
        <form onSubmit={handleSubmit} noValidate className="space-y-6">
          <CompanyFormFields values={values} errors={errors} onChange={(name, value) => setValues({ ...values, [name]: value })} />
          <DialogFooter className={dialogFooter}>
            <button type="button" className={outlineButton} onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className={primaryButton} disabled={saving}>
              {saving ? 'Saving...' : company ? 'Save changes' : 'Add company'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
