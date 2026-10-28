// User table for /admin/users: account (email and name), role, company,
// status and actions. Your own row has no Delete or Deactivate: the API
// refuses both for your own account.
// Part of Milestone 2: Admin & Permissions

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import type { User } from '@/lib/users/types';

interface UserTableProps {
  users: User[];
  currentUserId?: string;
  onDelete: (user: User) => void;
  onDeactivate: (userId: string) => void;
}

export const ROLE_VARIANT: Record<string, 'outline' | 'info' | 'muted'> = {
  developer: 'outline',
  admin: 'info',
  client: 'muted',
};

const fullName = (user: User) => [user.first_name, user.last_name].filter(Boolean).join(' ');

export function UserTable({ users, currentUserId, onDelete, onDeactivate }: UserTableProps) {
  if (users.length === 0) {
    return <p className="border-y border-foreground py-10 text-center text-muted-foreground">No users found</p>;
  }

  return (
    <Table className="border-y border-foreground">
      <TableHeader>
        <TableRow className="hover:bg-transparent">
          {['Account', 'Role', 'Company', 'Status'].map((label) => (
            <TableHead key={label} scope="col" className="first:pl-0">{label}</TableHead>
          ))}
          <TableHead scope="col"><span className="sr-only">Actions</span></TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {users.map((user) => {
          const isYou = user.id === currentUserId;
          const name = fullName(user);
          return (
            <TableRow key={user.id}>
              <TableCell className="pl-0">
                <div className="flex items-center gap-2">
                  <span className="break-all">{user.email}</span>
                  {isYou && <Badge variant="outline">You</Badge>}
                </div>
                {name && <div className="text-xs text-muted-foreground">{name}</div>}
              </TableCell>
              <TableCell>
                <Badge variant={ROLE_VARIANT[user.role] ?? 'outline'}>{user.role}</Badge>
              </TableCell>
              <TableCell>{user.company_name || <span className="text-muted-foreground">-</span>}</TableCell>
              <TableCell>
                <Badge variant={user.is_active ? 'success' : 'danger'}>{user.is_active ? 'Active' : 'Inactive'}</Badge>
              </TableCell>
              <TableCell className="whitespace-nowrap text-right">
                {isYou ? (
                  <span className="text-xs text-muted-foreground">This is you</span>
                ) : (
                  <div className="inline-flex gap-2">
                    {user.is_active && (
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => onDeactivate(user.id)}
                        aria-label={`Deactivate ${user.email}`}
                      >
                        Deactivate
                      </Button>
                    )}
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => onDelete(user)}
                      aria-label={`Delete ${user.email}`}
                    >
                      Delete
                    </Button>
                  </div>
                )}
              </TableCell>
            </TableRow>
          );
        })}
      </TableBody>
    </Table>
  );
}
