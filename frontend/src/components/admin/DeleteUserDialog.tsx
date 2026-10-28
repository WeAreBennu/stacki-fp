// Confirms a permanent user delete in an accessible dialog (it replaced a
// window.confirm prompt). Deletion removes the profile and the sign-in.

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Trash2 } from 'lucide-react';
import { eyebrow } from '@/components/ui/traveler';
import { destructiveButton, dialogFooter, dialogHeader, dialogTitle, outlineButton } from './adminStyles';
import type { User } from '@/lib/users/types';

interface DeleteUserDialogProps {
  user: User;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteUserDialog({ user, deleting, onCancel, onConfirm }: DeleteUserDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && !deleting && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>Users · Delete</p>
          <DialogTitle className={dialogTitle}>Delete this user?</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          <span className="font-mono">{user.email}</span> will be removed with their sign-in. This cannot be
          undone. To keep their history but stop them signing in, deactivate them instead.
        </DialogDescription>
        <DialogFooter className={dialogFooter}>
          <button type="button" className={outlineButton} onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button
            type="button"
            className={destructiveButton}
            onClick={onConfirm}
            disabled={deleting}
          >
            <Trash2 aria-hidden="true" />
            {deleting ? 'Deleting...' : 'Delete user'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
