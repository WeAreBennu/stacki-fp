// The frame every Clients dialog shares (#199): title, an explanation, the
// server's refusal as an alert, the fields and Cancel plus one action. It
// traps focus, closes on Escape (not while busy) and returns focus.

import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import { alertDestructive, dialogFooter, dialogHeader, dialogTitle, outlineButton, primaryButton } from '../../adminStyles';

interface ClientDialogProps {
  title: string;
  description: ReactNode;
  error: string | null;
  busy: boolean;
  // The action button, and what it reads while busy.
  submitLabel: string;
  busyLabel: string;
  onCancel: () => void;
  onSubmit: () => void;
  // Extra actions beside the main one (e.g. Deactivate on Remove).
  extraActions?: ReactNode;
  children?: ReactNode;
}

export function ClientDialog(props: ClientDialogProps) {
  const { title, description, error, busy, submitLabel, busyLabel, onCancel, onSubmit, extraActions, children } = props;
  return (
    // Always open while shown: a change only ever asks to close it.
    <Dialog open onOpenChange={() => !busy && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>Company · Clients</p>
          <DialogTitle className={dialogTitle}>{title}</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">{description}</DialogDescription>
        {error && (
          <div role="alert" className={alertDestructive}>
            <CircleAlert aria-hidden="true" />
            <span className="min-w-0 flex-1">{error}</span>
          </div>
        )}
        <form
          className="space-y-6"
          onSubmit={(event) => {
            event.preventDefault();
            onSubmit();
          }}
        >
          {children}
          <DialogFooter className={dialogFooter}>
            <button type="button" className={outlineButton} onClick={onCancel} disabled={busy}>
              Cancel
            </button>
            {extraActions}
            <button type="submit" className={primaryButton} disabled={busy}>
              {busy ? busyLabel : submitLabel}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
