// User table for /admin/users: account (email and name), role, company,
// status and actions. Your own row has no Delete or Deactivate: the API
// refuses both for your own account.
// Part of Milestone 2: Admin & Permissions

import { Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import type { User, UserRole } from '@/lib/users/types';
import { MarkDot, markClass } from './StatusMark';
import { cellSub, destructiveButton, emptyBlock, outlineButton, smallButton, table, td, th, tr } from './adminStyles';

interface UserTableProps {
  users: User[];
  currentUserId?: string;
  onDelete: (user: User) => void;
  onDeactivate: (userId: string) => void;
  onRoleChange: (userId: string, role: UserRole) => void;
  // Set only when the viewer may reset this user's password (admins; not a
  // client in email_link mode, who has no password).
  canResetPassword?: (user: User) => boolean;
  onResetPassword?: (user: User) => void;
}

// Role tags: admin in info, developer outlined, client muted.
export const ROLE_TEXT: Record<string, string> = {
  developer: 'text-foreground border-input',
  admin: 'text-info',
  client: 'text-muted-foreground',
};

const tag =
  'inline-flex h-5 items-center rounded-sm border border-transparent px-1.5 font-mono text-[11.2px] font-medium uppercase tracking-[0.05em] whitespace-nowrap';

const fullName = (user: User) => [user.first_name, user.last_name].filter(Boolean).join(' ');

const ROLE_OPTIONS: { value: UserRole; label: string }[] = [
  { value: 'client', label: 'Client' },
  { value: 'admin', label: 'Admin' },
  { value: 'developer', label: 'Developer' },
];

export function UserTable({
  users,
  currentUserId,
  onDelete,
  onDeactivate,
  onRoleChange,
  canResetPassword,
  onResetPassword,
}: UserTableProps) {
  if (users.length === 0) {
    return <p className={emptyBlock}>No users found</p>;
  }

  return (
    // relative: keeps the sr-only header text inside the scroll box on phones.
    <div className="relative overflow-x-auto">
      {/* No top rule: the page header's rule sits directly above (QA Map: separators). */}
      <table className={cn(table, 'border-t-0')}>
        <thead>
          <tr>
            {['Account', 'Role', 'Company', 'Status'].map((label) => (
              <th key={label} scope="col" className={th}>{label}</th>
            ))}
            <th scope="col" className={th}><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const isYou = user.id === currentUserId;
            const name = fullName(user);
            return (
              <tr key={user.id} className={tr}>
                <td className={td}>
                  <div className="flex items-center gap-2">
                    <span className="break-all font-mono text-xs">{user.email}</span>
                    {isYou && <span className={cn(tag, 'border-input text-foreground')}>You</span>}
                  </div>
                  {name && <div className={cellSub}>{name}</div>}
                </td>
                <td className={td}>
                  <span className={cn(tag, ROLE_TEXT[user.role])}>{user.role}</span>
                </td>
                <td className={td}>{user.company_name || <span className="text-muted-foreground">-</span>}</td>
                <td className={td}>
                  <span className={cn(markClass, user.is_active ? 'text-success' : 'text-muted-foreground')}>
                    <MarkDot />
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className={cn(td, 'whitespace-nowrap text-right')}>
                  {isYou ? (
                    <span className={cellSub}>This is you</span>
                  ) : (
                    <div className="inline-flex gap-2">
                      <select
                        aria-label={`Change role for ${user.email}`}
                        className={cn(outlineButton, smallButton)}
                        value={user.role}
                        onChange={(e) => onRoleChange(user.id, e.target.value as UserRole)}
                      >
                        {ROLE_OPTIONS.map(({ value, label }) => (
                          <option key={value} value={value}>{label}</option>
                        ))}
                      </select>
                      {onResetPassword && canResetPassword?.(user) && (
                        <button
                          type="button"
                          onClick={() => onResetPassword(user)}
                          className={cn(outlineButton, smallButton)}
                          aria-label={`Reset password for ${user.email}`}
                        >
                          Reset password
                        </button>
                      )}
                      {user.is_active && (
                        <button
                          type="button"
                          onClick={() => onDeactivate(user.id)}
                          className={cn(outlineButton, smallButton)}
                          aria-label={`Deactivate ${user.email}`}
                        >
                          Deactivate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDelete(user)}
                        className={cn(destructiveButton, smallButton)}
                        aria-label={`Delete ${user.email}`}
                      >
                        <Trash2 aria-hidden="true" />
                        Delete
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
