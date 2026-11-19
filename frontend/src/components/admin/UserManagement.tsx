// User management (/admin/users): every account with its role, company and
// status; create, edit details and email, change role, reset password
// (admins), deactivate, reactivate and delete. Changes are announced in a
// status line so screen reader users hear what happened.
// Part of Milestone 2: Admin & Permissions

import { useState } from 'react';
import { UserTable } from './UserTable';
import { CreateUserDialog } from './CreateUserDialog';
import { DeleteUserDialog } from './DeleteUserDialog';
import { ResetPasswordDialog } from './ResetPasswordDialog';
import { EditUserDialog } from './EditUserDialog';
import { useEditUserFlow } from './useEditUserFlow';
import { useUsers } from './useUsers';
import { useUserMutation } from './useUserMutation';
import { CircleAlert, CircleCheck, Plus } from 'lucide-react';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { alertDestructive, pageFacts, pageMain, primaryButton } from './adminStyles';
import type { User, UserRole } from '@/lib/users/types';
import { usesPassword, type ClientSignInMode } from '@/lib/auth/clientSignInMode';

interface UserManagementProps {
  currentUserId?: string;
  // The client sign-in mode, read server-side: decides who has a password.
  mode?: ClientSignInMode;
  // Only admins may reset passwords.
  canResetPasswords?: boolean;
}

export function UserManagement({ currentUserId, mode = 'password', canResetPasswords = false }: UserManagementProps) {
  const { users, loading, error: fetchError, refetch } = useUsers();
  const mutation = useUserMutation();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [deleting, setDeleting] = useState<User | null>(null);
  const [resetting, setResetting] = useState<User | null>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const error = fetchError || mutation.error;
  const edit = useEditUserFlow({
    save: mutation.editUser,
    onSaved: (message) => {
      setNotice(message);
      refetch();
    },
  });
  const active = users.filter((u) => u.is_active).length;

  const handleUserCreated = (email: string, role: UserRole) => {
    setShowCreateDialog(false);
    setNotice(usesPassword(role, mode) ? `Created ${email}` : `Created ${email}. An invite email is on its way.`);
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

  // Only reachable from ResetPasswordDialog, which renders only while `resetting` is set.
  const confirmReset = async (user: User, password: string) => {
    setBusy(true);
    try {
      await mutation.resetPassword(user.id, password);
      setNotice(`Set a temporary password for ${user.email}. They choose their own when they next sign in.`);
      setResetting(null);
      refetch();
    } catch {
      // error already captured in mutation.error; keep the dialog open to retry
    } finally {
      setBusy(false);
    }
  };

  const handleReactivate = async (userId: string) => {
    try {
      await mutation.reactivateUser(userId);
      setNotice(`Reactivated ${users.find((u) => u.id === userId)!.email}`);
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
            onReactivate={handleReactivate}
            onEdit={(user) => {
              setNotice('');
              mutation.clearError();
              edit.open(user);
            }}
            onRoleChange={handleRoleChange}
            canResetPassword={(user) => canResetPasswords && usesPassword(user.role, mode)}
            onResetPassword={(user) => {
              setNotice('');
              setResetting(user);
            }}
          />
        </div>
      )}

      {showCreateDialog && (
        <CreateUserDialog
          open={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleUserCreated}
          mode={mode}
        />
      )}

      {resetting && (
        <ResetPasswordDialog
          user={resetting}
          saving={busy}
          error={mutation.error}
          onCancel={() => setResetting(null)}
          onConfirm={(password) => confirmReset(resetting, password)}
        />
      )}

      {edit.editing && (
        <EditUserDialog
          user={edit.editing}
          saving={edit.saving}
          error={mutation.error}
          onCancel={edit.close}
          onSave={(changes) => edit.confirm(edit.editing!, changes)}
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
