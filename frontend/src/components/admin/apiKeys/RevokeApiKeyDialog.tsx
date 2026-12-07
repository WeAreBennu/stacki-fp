// Confirms revoking an API key. A revoked key is refused from the next
// request on and cannot be turned back on.

import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import { destructiveButton, dialogFooter, dialogHeader, dialogTitle, outlineButton } from '../adminStyles';

interface RevokeApiKeyDialogProps {
  name: string;
  revoking: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function RevokeApiKeyDialog({ name, revoking, onCancel, onConfirm }: RevokeApiKeyDialogProps) {
  return (
    <Dialog open onOpenChange={(open) => !open && !revoking && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>API keys · Revoke</p>
          <DialogTitle className={dialogTitle}>Revoke this key?</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          {name} will stop working at once. This cannot be undone; issue a new key to restore access.
        </DialogDescription>
        <DialogFooter className={dialogFooter}>
          <button type="button" className={outlineButton} onClick={onCancel} disabled={revoking}>
            Cancel
          </button>
          <button type="button" className={destructiveButton} onClick={onConfirm} disabled={revoking}>
            {revoking ? 'Revoking...' : 'Revoke key'}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
