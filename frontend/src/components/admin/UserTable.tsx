// User table for /admin/users: account (email and name), role, company,
// status and actions. Your own row has no Delete or Deactivate: the API
// refuses both for your own account.
// Part of Milestone 2: Admin & Permissions

import { cn } from '@/lib/utils';
import { eyebrow, quietButton } from '@/components/ui/traveler';
import type { User } from '@/lib/users/types';

interface UserTableProps {
  users: User[];
  currentUserId?: string;
  onDelete: (user: User) => void;
  onDeactivate: (userId: string) => void;
}

export const ROLE_TEXT: Record<string, string> = {
  developer: 'text-foreground',
  admin: 'text-primary',
  client: 'text-muted-foreground',
};

const fullName = (user: User) => [user.first_name, user.last_name].filter(Boolean).join(' ');

export function UserTable({ users, currentUserId, onDelete, onDeactivate }: UserTableProps) {
  if (users.length === 0) {
    return <p className="border-y border-foreground py-10 text-center text-muted-foreground">No users found</p>;
  }

  return (
    // relative: keeps the sr-only header text inside the scroll box on phones.
    <div className="relative overflow-x-auto">
      <table className="w-full border-y border-foreground text-left text-sm">
        <thead>
          <tr className="border-b border-border">
            {['Account', 'Role', 'Company', 'Status'].map((label) => (
              <th key={label} scope="col" className={cn(eyebrow, 'px-3 py-2 font-normal first:pl-0')}>{label}</th>
            ))}
            <th scope="col" className="px-3 py-2"><span className="sr-only">Actions</span></th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => {
            const isYou = user.id === currentUserId;
            const name = fullName(user);
            return (
              <tr key={user.id} className="border-b border-border last:border-b-0 hover:bg-muted/60">
                <td className="py-2.5 pr-3">
                  <div className="flex items-center gap-2">
                    <span className="break-all">{user.email}</span>
                    {isYou && (
                      <span className="border border-foreground px-1 font-mono text-[0.65rem] uppercase tracking-wider">You</span>
                    )}
                  </div>
                  {name && <div className="text-xs text-muted-foreground">{name}</div>}
                </td>
                <td className={cn('px-3 py-2.5 font-mono text-xs font-medium uppercase tracking-wider', ROLE_TEXT[user.role])}>
                  {user.role}
                </td>
                <td className="px-3 py-2.5">{user.company_name || <span className="text-muted-foreground">-</span>}</td>
                <td className="px-3 py-2.5">
                  <span
                    className={cn(
                      'font-mono text-xs font-medium uppercase tracking-wider',
                      user.is_active ? 'text-success' : 'text-destructive',
                    )}
                  >
                    {user.is_active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="whitespace-nowrap px-3 py-2.5 text-right">
                  {isYou ? (
                    <span className="text-xs text-muted-foreground">This is you</span>
                  ) : (
                    <div className="inline-flex gap-2">
                      {user.is_active && (
                        <button
                          type="button"
                          onClick={() => onDeactivate(user.id)}
                          className={cn(quietButton, 'h-8')}
                          aria-label={`Deactivate ${user.email}`}
                        >
                          Deactivate
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => onDelete(user)}
                        className={cn(quietButton, 'h-8 border-destructive/50 text-destructive hover:bg-destructive/5')}
                        aria-label={`Delete ${user.email}`}
                      >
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
