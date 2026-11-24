// The Clients section of a company's page (#199): the company's users, and
// adding a new client, linking an existing one, moving or removing one and
// choosing the main contact. Each change is audited by the server and
// announced through the page's status line.

import { useState } from 'react';
import { CircleAlert, Link2, UserPlus } from 'lucide-react';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';
import { authFetch } from '@/lib/db/authFetch';
import { setMainContactRequest } from '@/lib/companies/clients/clientRequests';
import { memberName } from '@/lib/companies/clients/memberLabels';
import type { CompanyMember } from '@/lib/companies/clients/types';
import type { Company } from '@/lib/companies/types';
import { alertDestructive, outlineButton } from '../../adminStyles';
import { ListFetchError } from '../../ListFetchError';
import { ClientDialogs, type OpenDialog } from './ClientDialogs';
import { ClientTable, type ClientAction } from './ClientTable';
import { useClientAction } from './useClientAction';
import { useCompanyClients } from './useCompanyClients';

interface CompanyClientsProps {
  company: Company;
  mode: ClientSignInMode;
  onCompanyChanged: (company: Company, notice: string) => void;
  onNotice: (notice: string) => void;
}

export function CompanyClients({ company, mode, onCompanyChanged, onNotice }: CompanyClientsProps) {
  const { clients, reload } = useCompanyClients(company.id);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  const mainContact = useClientAction();

  const finish = (notice: string) => {
    setDialog(null);
    reload();
    onNotice(notice);
  };
  // The server cleared the main contact if it was them.
  const left = (member: CompanyMember, notice: string) => {
    if (member.id !== company.main_contact_id) return finish(notice);
    setDialog(null);
    reload();
    onCompanyChanged({ ...company, main_contact_id: null }, notice);
  };
  const setMain = (member: CompanyMember, userId: string | null) => {
    const notice = userId ? `${memberName(member)} is now the main contact` : 'The company has no main contact now';
    return mainContact.run(() => setMainContactRequest(authFetch, company.id, userId), (next) => onCompanyChanged(next, notice));
  };
  const act = (member: CompanyMember, action: ClientAction): void => {
    if (action === 'make_main') void setMain(member, member.id);
    else if (action === 'clear_main') void setMain(member, null);
    else setDialog({ kind: action, member });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap gap-3">
        <button type="button" className={outlineButton} onClick={() => setDialog({ kind: 'add' })}>
          <UserPlus aria-hidden="true" />
          Add client
        </button>
        <button type="button" className={outlineButton} onClick={() => setDialog({ kind: 'link' })}>
          <Link2 aria-hidden="true" />
          Link existing client
        </button>
      </div>
      {mainContact.error && (
        <div role="alert" className={alertDestructive}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{mainContact.error}</span>
        </div>
      )}
      {clients.state === 'loading' && <PageSkeleton label="Loading clients..." kind="table" />}
      {clients.state === 'error' && <ListFetchError message={clients.message} onRetry={reload} />}
      {clients.state === 'ready' && (
        <ClientTable members={clients.members} mainContactId={company.main_contact_id} busy={mainContact.busy} onAction={act} />
      )}
      <ClientDialogs dialog={dialog} company={company} mode={mode} onCancel={() => setDialog(null)} onChanged={finish} onLeft={left} />
    </div>
  );
}
