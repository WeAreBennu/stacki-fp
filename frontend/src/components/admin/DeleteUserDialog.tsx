// Confirms a permanent user delete in an accessible dialog (it replaced a
// window.confirm prompt). Deletion removes the profile and the sign-in.

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow, quietButton } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';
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
        <DialogHeader className="border-b border-foreground pb-3">
          <p className={eyebrow}>Users · Delete</p>
          <DialogTitle className="text-xl font-semibold">Delete this user?</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          <span className="font-mono">{user.email}</span> will be removed with their sign-in. This cannot be
          undone. To keep their history but stop them signing in, deactivate them instead.
        </DialogDescription>
        <DialogFooter>
          <button type="button" className={quietButton} onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button
            type="button"
            className={cn(quietButton, 'border-destructive bg-destructive text-destructive-foreground hover:bg-destructive/90')}
            onClick={onConfirm}
            disabled={deleting}
          >
            {deleting ? 'Deleting...' : 'Delete user'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
