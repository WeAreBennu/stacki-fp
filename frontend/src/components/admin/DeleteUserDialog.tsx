// Confirms a permanent user delete in an accessible dialog (it replaced a
// window.confirm prompt). Deletion removes the profile and the sign-in.

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Eyebrow } from '@/components/ui/eyebrow';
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
          <Eyebrow>Users · Delete</Eyebrow>
          <DialogTitle>Delete this user?</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-foreground">
          <span className="font-mono">{user.email}</span> will be removed with their sign-in. This cannot be
          undone. To keep their history but stop them signing in, deactivate them instead.
        </DialogDescription>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel} disabled={deleting}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm} disabled={deleting}>
            {deleting ? 'Deleting...' : 'Delete user'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
