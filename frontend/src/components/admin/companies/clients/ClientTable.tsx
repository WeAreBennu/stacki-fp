// The Clients section's table (#199): each user of the company with name,
// email, status and last sign-in, the main contact marked, and the row
// actions. Every action button names the person it acts on.

import { cn } from '@/lib/utils';
import { lastSignIn, memberName, memberStatus } from '@/lib/companies/clients/memberLabels';
import type { CompanyMember } from '@/lib/companies/clients/types';
import { MarkDot, markClass } from '../../StatusMark';
import { cellSub, emptyBlock, mono, outlineButton, smallButton, table, td, th, tr } from '../../adminStyles';

export type ClientAction = 'make_main' | 'clear_main' | 'move' | 'remove';

interface ClientTableProps {
  members: readonly CompanyMember[];
  mainContactId: string | null;
  busy: boolean;
  onAction: (member: CompanyMember, action: ClientAction) => void;
}

const ACTION_LABELS: Record<ClientAction, string> = {
  make_main: 'Make main contact',
  clear_main: 'Clear main contact',
  move: 'Move',
  remove: 'Remove',
};

function rowActions(member: CompanyMember, isMain: boolean): ClientAction[] {
  if (isMain) return ['clear_main', 'move', 'remove'];
  return member.is_active ? ['make_main', 'move', 'remove'] : ['move', 'remove'];
}

export function ClientTable({ members, mainContactId, busy, onAction }: ClientTableProps) {
  if (members.length === 0) return <p className={emptyBlock}>No clients yet. Add one, or link an existing client.</p>;
  return (
    <div className="relative overflow-x-auto">
      <table className={table}>
        <caption className="sr-only">Clients of this company</caption>
        <thead>
          <tr>
            {['Name', 'Email', 'Status', 'Last sign-in'].map((label) => (
              <th key={label} scope="col" className={th}>{label}</th>
            ))}
            <th scope="col" className={th}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {members.map((member) => {
            const isMain = member.id === mainContactId;
            const name = memberName(member);
            return (
              <tr key={member.id} className={tr}>
                <td className={td}>
                  <span className="font-semibold">{name}</span>
                  {isMain && <div className={cellSub}>Main contact</div>}
                </td>
                <td className={cn(td, 'max-w-64 truncate font-mono text-xs')}>{member.email}</td>
                <td className={td}>
                  <span className={cn(markClass, member.is_active ? 'text-success' : 'text-muted-foreground')}>
                    <MarkDot />
                    {memberStatus(member)}
                  </span>
                </td>
                <td className={cn(td, mono)}>{lastSignIn(member.last_sign_in_at)}</td>
                <td className={cn(td, 'text-right')}>
                  <div className="flex flex-wrap justify-end gap-2">
                    {rowActions(member, isMain).map((action) => (
                      <button
                        key={action}
                        type="button"
                        disabled={busy}
                        aria-label={`${ACTION_LABELS[action]}: ${name}`}
                        className={cn(outlineButton, smallButton)}
                        onClick={() => onAction(member, action)}
                      >
                        {ACTION_LABELS[action]}
                      </button>
                    ))}
                  </div>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
