// Loads a company's users for its Clients section (#199), and reloads them
// after a change.

import { useCallback, useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import { listMembersRequest } from '@/lib/companies/clients/clientRequests';
import type { CompanyMember } from '@/lib/companies/clients/types';

export type CompanyClients =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; members: CompanyMember[] };

export function useCompanyClients(companyId: string): { clients: CompanyClients; reload: () => void } {
  const [clients, setClients] = useState<CompanyClients>({ state: 'loading' });

  const reload = useCallback(() => {
    void listMembersRequest(authFetch, companyId).then((result) =>
      setClients(result.ok ? { state: 'ready', members: result.data } : { state: 'error', message: result.message }),
    );
  }, [companyId]);

  useEffect(reload, [reload]);
  return { clients, reload };
}
