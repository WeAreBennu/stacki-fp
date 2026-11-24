// Moves a client to another company, for someone who changed employer
// (#199). Their past submissions stay under this company, the one they were
// submitted for; new build sheets are for the new company. If they were the
// main contact here, this company no longer has one. Audited by the server.

import { useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import { linkClientRequest } from '@/lib/companies/clients/clientRequests';
import { memberName } from '@/lib/companies/clients/memberLabels';
import type { CompanyMember } from '@/lib/companies/clients/types';
import { CompanyPicker } from '../../CompanyPicker';
import { useCompanyOptions } from '../../useCompanyOptions';
import { ClientDialog } from './ClientDialog';
import { useClientAction } from './useClientAction';

interface MoveClientDialogProps {
  companyId: string;
  member: CompanyMember;
  onCancel: () => void;
  onMoved: (notice: string) => void;
}

export function MoveClientDialog({ companyId, member, onCancel, onMoved }: MoveClientDialogProps) {
  const companies = useCompanyOptions();
  const options = companies.options.filter((option) => option.id !== companyId);
  const [target, setTarget] = useState('');
  const { busy, error, run } = useClientAction();
  const name = memberName(member);

  const submit = () => {
    const targetName = options.find((option) => option.id === target)?.name;
    return run(() => linkClientRequest(authFetch, target, member.id), () => onMoved(`Moved ${name} to ${targetName}`));
  };

  return (
    <ClientDialog
      title={`Move ${name}`}
      description="For someone who changed employer. Their past submissions stay under this company; new build sheets are for the new one."
      error={error}
      busy={busy}
      submitLabel="Move client"
      busyLabel="Moving..."
      onCancel={onCancel}
      onSubmit={submit}
    >
      <CompanyPicker id="move-company" value={target} options={options} status={companies.status} required disabled={busy} onChange={setTarget} />
    </ClientDialog>
  );
}
