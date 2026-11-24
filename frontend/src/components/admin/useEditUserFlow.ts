// The Edit user dialog's state on User management (#197): which user is
// being edited, whether a save runs, and what to announce once it is saved.
// A failed save keeps the dialog open; the error comes from the mutation.

import { useState } from 'react';
import type { UpdateUserInput, User } from '@/lib/users/types';

export function editNotice(user: User, changes: UpdateUserInput): string {
  return changes.email
    ? `Saved ${user.email}. They now sign in with ${changes.email}.`
    : `Saved changes to ${user.email}`;
}

interface EditUserFlowOptions {
  save: (id: string, changes: UpdateUserInput) => Promise<void>;
  onSaved: (notice: string) => void;
}

export function useEditUserFlow({ save, onSaved }: EditUserFlowOptions) {
  const [editing, setEditing] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  // Only reachable from EditUserDialog, which renders only while `editing` is set.
  const confirm = async (user: User, changes: UpdateUserInput) => {
    setSaving(true);
    try {
      await save(user.id, changes);
      setEditing(null);
      onSaved(editNotice(user, changes));
    } catch {
      // error already captured by the mutation; keep the dialog open to retry
    } finally {
      setSaving(false);
    }
  };

  return { editing, saving, open: setEditing, close: () => setEditing(null), confirm };
}
