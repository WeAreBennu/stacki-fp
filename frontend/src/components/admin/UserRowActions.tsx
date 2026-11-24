// The actions on one row of User management: edit, role, reset password,
// reactivate or deactivate, and delete. Each is labelled with the account's
// email so a screen reader user knows which row a button belongs to.

import type { ReactNode } from 'react';
import { Pencil, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { User, UserRole } from '@/lib/users/types';
import { destructiveButton, outlineButton, smallButton } from './adminStyles';

export interface UserRowHandlers {
  onDelete: (user: User) => void;
  onDeactivate: (userId: string) => void;
  onRoleChange: (userId: string, role: UserRole) => void;
  // Set only when the viewer may reset this user's password (admins; not a
  // client in email_link mode, who has no password).
  canResetPassword?: (user: User) => boolean;
  onResetPassword?: (user: User) => void;
  // Admins only: edit details and email; reactivate an inactive user.
  onEdit?: (user: User) => void;
  onReactivate?: (userId: string) => void;
}

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'client', label: 'Client' },
  { value: 'admin', label: 'Admin' },
  { value: 'developer', label: 'Developer' },
];

function RowButton({ label, onClick, danger = false, children }: { label: string; onClick: () => void; danger?: boolean; children: ReactNode }) {
  return (
    <button type="button" onClick={onClick} className={cn(danger ? destructiveButton : outlineButton, smallButton)} aria-label={label}>
      {children}
    </button>
  );
}

export function UserRowActions({ user, ...on }: { user: User } & UserRowHandlers) {
  return (
    <div className="inline-flex gap-2">
      {on.onEdit && (
        <RowButton label={`Edit ${user.email}`} onClick={() => on.onEdit!(user)}>
          <Pencil aria-hidden="true" />
          Edit
        </RowButton>
      )}
      <select
        aria-label={`Change role for ${user.email}`}
        className={cn(outlineButton, smallButton)}
        value={user.role}
        onChange={(e) => on.onRoleChange(user.id, e.target.value as UserRole)}
      >
        {ROLE_OPTIONS.map(({ value, label }) => (
          <option key={value} value={value}>{label}</option>
        ))}
      </select>
      {on.onResetPassword && on.canResetPassword?.(user) && (
        <RowButton label={`Reset password for ${user.email}`} onClick={() => on.onResetPassword!(user)}>
          Reset password
        </RowButton>
      )}
      {!user.is_active && on.onReactivate && (
        <RowButton label={`Reactivate ${user.email}`} onClick={() => on.onReactivate!(user.id)}>
          Reactivate
        </RowButton>
      )}
      {user.is_active && (
        <RowButton label={`Deactivate ${user.email}`} onClick={() => on.onDeactivate(user.id)}>
          Deactivate
        </RowButton>
      )}
      <RowButton danger label={`Delete ${user.email}`} onClick={() => on.onDelete(user)}>
        <Trash2 aria-hidden="true" />
        Delete
      </RowButton>
    </div>
  );
}
