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
import { CircleAlert, CircleCheck, Plus } from 'lucide-react';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { alertDestructive, pageFacts, pageMain, primaryButton } from './adminStyles';
import { isStaffRole, type User, type UserRole } from '@/lib/users/types';

export function UserManagement({ currentUserId }: { currentUserId?: string }) {
  const { users, loading, error: fetchError, refetch } = useUsers();
  const mutation = useUserMutation();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const error = fetchError || mutation.error;
  const active = users.filter((u) => u.is_active).length;

  const handleUserCreated = (email: string, role: UserRole) => {
    setShowCreateDialog(false);
    setNotice(isStaffRole(role) ? `Created ${email}` : `Created ${email}. An invite email is on its way.`);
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

  const handleRoleChange = async (userId: string, role: UserRole) => {
    try {
      await mutation.changeRole(userId, role);
      setNotice(`${users.find((u) => u.id === userId)!.email} is now ${role}`);
      refetch();
    } catch {
      // error already captured in mutation.error
    }
  };

  return (
    <main className={pageMain}>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Admin · Users</p>
          <h1 className={pageTitle}>Users</h1>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          {users.length > 0 && (
            <p className={pageFacts}>
              {users.length} accounts · {active} active
            </p>
          )}
          <button type="button" className={primaryButton} onClick={() => setShowCreateDialog(true)}>
            <Plus aria-hidden="true" />
            Create user
          </button>
        </div>
      </header>

      <p role="status" className="flex items-center gap-2 text-sm font-semibold text-success empty:hidden">
        {notice && <CircleCheck aria-hidden="true" className="size-4 shrink-0" />}
        {notice}
      </p>

      {error && (
        <div role="alert" className={alertDestructive}>
          <CircleAlert aria-hidden="true" />
          <span className="min-w-0 flex-1">{error}</span>
        </div>
      )}

      {loading && users.length === 0 ? (
        <PageSkeleton label="Loading users..." kind="table" />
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
            onRoleChange={handleRoleChange}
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
