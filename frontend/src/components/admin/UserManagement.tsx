// User management (/admin/users): every account with its role, company and
// status; create, deactivate and delete. Changes are announced in a status
// line so screen reader users hear what happened.
// Part of Milestone 2: Admin & Permissions

import { useState } from 'react';
import { UserTable } from './UserTable';
import { CreateUserDialog } from './CreateUserDialog';
import { DeleteUserDialog } from './DeleteUserDialog';
import { useUsers } from './useUsers';
import { useUserMutation } from './useUserMutation';
import { PageHeader } from '@/components/layout/PageHeader';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import type { User } from '@/lib/users/types';

export function UserManagement({ currentUserId }: { currentUserId?: string }) {
  const { users, loading, error: fetchError, refetch } = useUsers();
  const mutation = useUserMutation();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const error = fetchError || mutation.error;
  const active = users.filter((u) => u.is_active).length;

  const handleUserCreated = (email: string) => {
    setShowCreateDialog(false);
    setNotice(`Created ${email}`);
    refetch();
  };

  // Only reachable from DeleteUserDialog, which renders only while `deleting` is set.
  const confirmDelete = async (user: User) => {
    setBusy(true);
    try {
      await mutation.deleteUser(user.id);
      setNotice(`Deleted ${user.email}`);
      refetch();
    } catch {
      // error already captured in mutation.error
    } finally {
      setBusy(false);
      setDeleting(null);
    }
  };

  const handleUserDeactivated = async (userId: string) => {
    try {
      await mutation.deactivateUser(userId);
      setNotice(`Deactivated ${users.find((u) => u.id === userId)!.email}`);
      refetch();
    } catch {
      // error already captured in mutation.error
    }
  };

  return (
    <main className="space-y-8 px-4 py-8 sm:px-8">
      <PageHeader eyebrow="Admin · Users" title="Users">
        {users.length > 0 && (
          <p className="font-mono text-sm tabular-nums text-muted-foreground">
            {users.length} accounts · {active} active
          </p>
        )}
        <Button onClick={() => setShowCreateDialog(true)}>Create user</Button>
      </PageHeader>

      <p role="status" className="empty:hidden text-sm font-medium text-success">{notice}</p>

      {error && (
        <Alert variant="destructive">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      {loading && users.length === 0 ? (
        <p className="text-sm text-muted-foreground">Loading users...</p>
      ) : (
        <div aria-busy={loading}>
          <UserTable
            users={users}
            currentUserId={currentUserId}
            onDelete={(user) => {
              setNotice('');
              setDeleting(user);
            }}
            onDeactivate={handleUserDeactivated}
          />
        </div>
      )}

      {showCreateDialog && (
        <CreateUserDialog
          open={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleUserCreated}
        />
      )}

      {deleting && (
        <DeleteUserDialog
          user={deleting}
          deleting={busy}
          onCancel={() => setDeleting(null)}
          onConfirm={() => confirmDelete(deleting)}
        />
      )}
    </main>
  );
}
