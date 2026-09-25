// User table component
// Part of Milestone 2: Admin & Permissions

import { Button } from '@/components/ui/button';
import type { User } from '@/lib/users/types';

interface UserTableProps {
  users: User[];
  onDelete: (userId: string) => void;
  onDeactivate: (userId: string) => void;
  // Given only to admins: verify or revoke US person status (not their own).
  onSetUsPerson?: (userId: string, verified: boolean) => void;
  usPersonVerifierId?: string;
}

export function UserTable({ users, onDelete, onDeactivate, onSetUsPerson, usPersonVerifierId }: UserTableProps) {
  const getRoleBadgeColor = (role: string) => {
    switch (role) {
      case 'developer':
        return 'bg-purple-100 text-purple-800';
      case 'admin':
        return 'bg-blue-100 text-blue-800';
      case 'client':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  return (
    <div className="overflow-x-auto">
      <table className="w-full">
        <thead>
          <tr className="border-b">
            <th className="text-left p-4 font-medium">Email</th>
            <th className="text-left p-4 font-medium">Role</th>
            <th className="text-left p-4 font-medium">Company</th>
            <th className="text-left p-4 font-medium">Status</th>
            <th className="text-left p-4 font-medium">US person</th>
            <th className="text-right p-4 font-medium">Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((user) => (
            <tr key={user.id} className="border-b hover:bg-muted/50">
              <td className="p-4">{user.email}</td>
              <td className="p-4">
                <span className={`px-2 py-1 rounded-full text-xs font-medium ${getRoleBadgeColor(user.role)}`}>
                  {user.role}
                </span>
              </td>
              <td className="p-4">{user.company_name || '-'}</td>
              <td className="p-4">
                {user.is_active ? (
                  <span className="text-green-600">Active</span>
                ) : (
                  <span className="text-red-600">Inactive</span>
                )}
              </td>
              <td className="p-4">{user.us_person_verified ? 'Verified' : 'Not verified'}</td>
              <td className="p-4 text-right space-x-2">
                {onSetUsPerson && user.id !== usPersonVerifierId && (
                  <Button
                    variant="outline"
                    size="sm"
                    aria-label={`${user.us_person_verified ? 'Revoke' : 'Verify'} US person status for ${user.email}`}
                    onClick={() => onSetUsPerson(user.id, !user.us_person_verified)}
                  >
                    {user.us_person_verified ? 'Revoke US person' : 'Verify US person'}
                  </Button>
                )}
                {user.is_active && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={() => onDeactivate(user.id)}
                  >
                    Deactivate
                  </Button>
                )}
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={() => onDelete(user.id)}
                >
                  Delete
                </Button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {users.length === 0 && (
        <div className="text-center py-8 text-muted-foreground">
          No users found
        </div>
      )}
    </div>
  );
}
