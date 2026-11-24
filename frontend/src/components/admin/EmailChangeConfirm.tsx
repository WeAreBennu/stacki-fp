// The Edit user dialog's confirmation step for a new sign-in email: the user
// signs in with the new address from then on. Focus moves to the confirm
// button, which is described by the explanation.

import { dialogFooter, outlineButton, primaryButton } from './adminStyles';
import { DialogFooter } from '@/components/ui/dialog';

interface EmailChangeConfirmProps {
  from: string;
  to: string;
  saving: boolean;
  onBack: () => void;
  onConfirm: () => void;
}

export function EmailChangeConfirm({ from, to, saving, onBack, onConfirm }: EmailChangeConfirmProps) {
  return (
    <div className="space-y-6">
      <p id="edit-user-email-change" className="text-sm text-foreground">
        The sign-in email changes from <span className="font-mono">{from}</span> to{' '}
        <span className="font-mono">{to}</span>. They sign in with the new address from now on; the old one stops
        working.
      </p>
      <DialogFooter className={dialogFooter}>
        <button type="button" className={outlineButton} onClick={onBack} disabled={saving}>
          Back
        </button>
        <button
          type="button"
          className={primaryButton}
          onClick={onConfirm}
          disabled={saving}
          aria-describedby="edit-user-email-change"
          autoFocus
        >
          {saving ? 'Saving...' : 'Change email and save'}
        </button>
      </DialogFooter>
    </div>
  );
}
