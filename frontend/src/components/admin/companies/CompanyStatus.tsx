// The Status section of a company's page (#198): deactivate or reactivate,
// and delete. A deactivated company is hidden from the company pickers; its
// users and submissions are kept. Delete is refused for a company in use,
// and the refusal says why next to a Deactivate button.

import { useState } from 'react';
import { CircleAlert, Trash2 } from 'lucide-react';
import { authFetch } from '@/lib/db/authFetch';
import { deleteCompanyRequest, updateCompanyRequest } from '@/lib/companies/companyRequests';
import type { Company } from '@/lib/companies/types';
import { alertDestructive, destructiveButton, outlineButton } from '../adminStyles';
import { DeleteCompanyDialog } from './DeleteCompanyDialog';

interface CompanyStatusProps {
  company: Company;
  onChanged: (company: Company, notice: string) => void;
  onDeleted: () => void;
}

export function CompanyStatus({ company, onChanged, onDeleted }: CompanyStatusProps) {
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setActive = async (is_active: boolean) => {
    setBusy(true);
    setError(null);
    const result = await updateCompanyRequest(authFetch, company.id, { is_active });
    setBusy(false);
    if (!result.ok) return setError(result.message);
    onChanged(result.data, is_active ? `Reactivated ${company.name}` : `Deactivated ${company.name}`);
  };

  const remove = async () => {
    setBusy(true);
    const result = await deleteCompanyRequest(authFetch, company.id);
    setBusy(false);
    setConfirming(false);
    if (result.ok) return onDeleted();
    setError(result.message);
  };

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm">
        {company.is_active
          ? 'Active: offered when creating or editing a user.'
          : 'Deactivated: hidden from the company pickers. Its users and submissions are kept.'}
      </p>
      {error && (
        <div role="alert" className={alertDestructive}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      )}
      <div className="flex flex-wrap gap-3">
        <button type="button" className={outlineButton} disabled={busy} onClick={() => setActive(!company.is_active)}>
          {company.is_active ? 'Deactivate company' : 'Reactivate company'}
        </button>
        <button type="button" className={destructiveButton} disabled={busy} onClick={() => setConfirming(true)}>
          <Trash2 aria-hidden="true" />
          Delete company
        </button>
      </div>
      {confirming && (
        <DeleteCompanyDialog name={company.name} deleting={busy} onCancel={() => setConfirming(false)} onConfirm={remove} />
      )}
    </div>
  );
}
