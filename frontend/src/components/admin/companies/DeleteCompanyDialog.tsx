// Confirms deleting a company (#198). The server refuses a company that has
// users or submissions; the page then offers deactivating instead.

import { Trash2 } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import { destructiveButton, dialogFooter, dialogHeader, dialogTitle, outlineButton } from '../adminStyles';

interface DeleteCompanyDialogProps {
  name: string;
  deleting: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function DeleteCompanyDialog({ name, deleting, onCancel, onConfirm }: DeleteCompanyDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && !deleting && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>Companies · Delete</p>
          <DialogTitle className={dialogTitle}>Delete this company?</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          {name} will be removed. This cannot be undone. Only a company with no users and no submissions can be
          deleted; to keep its records, deactivate it instead.
        </DialogDescription>
        <DialogFooter className={dialogFooter}>
          <button type="button" className={outlineButton} onClick={onCancel} disabled={deleting}>
            Cancel
          </button>
          <button type="button" className={destructiveButton} onClick={onConfirm} disabled={deleting}>
            <Trash2 aria-hidden="true" />
            {deleting ? 'Deleting...' : 'Delete company'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
