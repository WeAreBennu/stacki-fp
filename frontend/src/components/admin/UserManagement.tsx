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
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import type { User } from '@/lib/users/types';

const primaryButton =
  'inline-flex h-9 items-center justify-center rounded-sm bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2';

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
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · Users</p>
          <h1 className={pageTitle}>Users</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {users.length > 0 && (
            <p className="font-mono text-sm tabular-nums text-muted-foreground">
              {users.length} accounts · {active} active
            </p>
          )}
          <button type="button" className={primaryButton} onClick={() => setShowCreateDialog(true)}>
            Create user
          </button>
        </div>
      </header>

      <p role="status" className="empty:hidden text-sm font-medium text-success">{notice}</p>

      {error && (
        <p role="alert" className="border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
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
