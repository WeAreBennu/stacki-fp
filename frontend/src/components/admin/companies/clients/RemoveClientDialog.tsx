// Removes a client from this company, or deactivates their account (#199).
// Removing keeps the account and the submissions (under this company), but
// they cannot start or send a build sheet until linked to a company again;
// they see a message to contact QP. Deactivating stops them signing in and
// keeps them in the company. Both are audited by the server.

import { authFetch } from '@/lib/db/authFetch';
import { deactivateClientRequest, unlinkClientRequest } from '@/lib/companies/clients/clientRequests';
import { memberName } from '@/lib/companies/clients/memberLabels';
import type { CompanyMember } from '@/lib/companies/clients/types';
import { destructiveButton } from '../../adminStyles';
import { ClientDialog } from './ClientDialog';
import { useClientAction } from './useClientAction';

interface RemoveClientDialogProps {
  companyId: string;
  member: CompanyMember;
  onCancel: () => void;
  // They left the company (and stopped being its main contact, if they were).
  onRemoved: (notice: string) => void;
  onDeactivated: (notice: string) => void;
}

export function RemoveClientDialog({ companyId, member, onCancel, onRemoved, onDeactivated }: RemoveClientDialogProps) {
  const { busy, error, run } = useClientAction();
  const name = memberName(member);

  const unlink = () => run(() => unlinkClientRequest(authFetch, companyId, member.id), () => onRemoved(`Removed ${name} from the company`));
  const deactivate = () => run(() => deactivateClientRequest(authFetch, member.id), () => onDeactivated(`Deactivated ${name}`));

  return (
    <ClientDialog
      title={`Remove ${name}?`}
      description="Removing keeps their account and submissions, but they cannot start a build sheet until they are linked to a company again. Deactivating stops them signing in and keeps them in this company."
      error={error}
      busy={busy}
      submitLabel="Remove from company"
      busyLabel="Working..."
      onCancel={onCancel}
      onSubmit={unlink}
      extraActions={
        member.is_active && (
          <button type="button" className={destructiveButton} onClick={deactivate} disabled={busy}>
            Deactivate account
          </button>
        )
      }
    />
  );
}
