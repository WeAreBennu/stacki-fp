// Which Clients dialog is open (#199), and the one to show for it.

import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';
import type { CompanyMember } from '@/lib/companies/clients/types';
import type { Company } from '@/lib/companies/types';
import { AddClientDialog } from './AddClientDialog';
import { LinkClientDialog } from './LinkClientDialog';
import { MoveClientDialog } from './MoveClientDialog';
import { RemoveClientDialog } from './RemoveClientDialog';

export type OpenDialog =
  | { kind: 'add' }
  | { kind: 'link' }
  | { kind: 'move'; member: CompanyMember }
  | { kind: 'remove'; member: CompanyMember };

interface ClientDialogsProps {
  dialog: OpenDialog | null;
  company: Company;
  mode: ClientSignInMode;
  onCancel: () => void;
  // A user joined or changed in the company.
  onChanged: (notice: string) => void;
  // A user left the company: if they were its main contact, it has none now.
  onLeft: (member: CompanyMember, notice: string) => void;
}

export function ClientDialogs({ dialog, company, mode, onCancel, onChanged, onLeft }: ClientDialogsProps) {
  if (!dialog) return null;
  const shared = { companyId: company.id, onCancel };
  if (dialog.kind === 'add') return <AddClientDialog {...shared} companyName={company.name} mode={mode} onAdded={onChanged} />;
  if (dialog.kind === 'link') return <LinkClientDialog {...shared} companyName={company.name} onLinked={onChanged} />;
  const { member } = dialog;
  if (dialog.kind === 'move') return <MoveClientDialog {...shared} member={member} onMoved={(notice) => onLeft(member, notice)} />;
  return (
    <RemoveClientDialog {...shared} member={member} onRemoved={(notice) => onLeft(member, notice)} onDeactivated={onChanged} />
  );
}
