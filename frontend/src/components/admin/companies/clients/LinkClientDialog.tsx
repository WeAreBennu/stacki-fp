// Links an existing client who has no company to this one (#199). To take a
// client from another company, move them from that company's page. Audited
// by the server.

import { useEffect, useState } from 'react';
import { fieldLabel, fieldStack } from '@/components/forms/fieldStyles';
import { fieldClass } from '@/components/ui/traveler';
import { authFetch } from '@/lib/db/authFetch';
import { linkClientRequest, listUsersRequest, unlinkedClients } from '@/lib/companies/clients/clientRequests';
import { memberName } from '@/lib/companies/clients/memberLabels';
import type { User } from '@/lib/users/types';
import { ClientDialog } from './ClientDialog';
import { useClientAction } from './useClientAction';

interface LinkClientDialogProps {
  companyId: string;
  companyName: string;
  onCancel: () => void;
  onLinked: (notice: string) => void;
}

const optionLabel = (user: User) => (user.is_active ? `${memberName(user)} (${user.email})` : `${memberName(user)} (${user.email}, deactivated)`);

// The clients that may be linked, or why there are none to show yet.
function useUnlinkedClients(): { clients: User[]; status: string | null } {
  const [clients, setClients] = useState<User[] | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  useEffect(() => {
    void listUsersRequest(authFetch).then((result) => (result.ok ? setClients(unlinkedClients(result.data)) : setFailed(result.message)));
  }, []);
  if (failed) return { clients: [], status: failed };
  if (!clients) return { clients: [], status: 'Loading clients...' };
  return { clients, status: clients.length === 0 ? 'Every client already belongs to a company.' : null };
}

export function LinkClientDialog({ companyId, companyName, onCancel, onLinked }: LinkClientDialogProps) {
  const { clients, status } = useUnlinkedClients();
  const [userId, setUserId] = useState('');
  const { busy, error, run } = useClientAction();
  const chosen = clients.find((client) => client.id === userId);

  const submit = () => run(() => linkClientRequest(authFetch, companyId, userId), () => onLinked(`Linked ${memberName(chosen as User)}`));

  return (
    <ClientDialog
      title="Link existing client"
      description={`Pick a client who has no company yet. They join ${companyName} and can start build sheets again.`}
      error={error}
      busy={busy}
      submitLabel="Link client"
      busyLabel="Linking..."
      onCancel={onCancel}
      onSubmit={submit}
    >
      <div className={fieldStack}>
        <label htmlFor="link-client" className={fieldLabel}>Client</label>
        <select
          id="link-client"
          required
          className={fieldClass}
          value={userId}
          aria-describedby={status ? 'link-client-status' : undefined}
          onChange={(e) => setUserId(e.target.value)}
          disabled={busy}
        >
          <option value="">Choose a client</option>
          {clients.map((client) => (
            <option key={client.id} value={client.id}>{optionLabel(client)}</option>
          ))}
        </select>
        {status && <p id="link-client-status" className="text-xs text-muted-foreground">{status}</p>}
      </div>
    </ClientDialog>
  );
}
