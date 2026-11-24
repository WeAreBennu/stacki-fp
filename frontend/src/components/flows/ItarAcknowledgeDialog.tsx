// Modal dialog shown when the customer answers Yes to the ITAR question.
// Acknowledge keeps Yes and disables file uploads; Cancel sets No;
// Close (X), Escape, or clicking outside clears the answer.

import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';

interface ItarAcknowledgeDialogProps {
  open: boolean;
  onAcknowledge(): void;
  onCancel(): void;
  onDismiss(): void;
}

export function ItarAcknowledgeDialog({
  open,
  onAcknowledge,
  onCancel,
  onDismiss,
}: ItarAcknowledgeDialogProps) {
  return (
    // This dialog has no trigger, so its only open-state change is a close request.
    <Dialog open={open} onOpenChange={() => onDismiss()}>
      <DialogContent aria-modal="true">
        <DialogHeader>
          <p className={eyebrow}>Build sheet - ITAR notice</p>
          <DialogTitle>ITAR-controlled build sheet</DialogTitle>
          <DialogDescription>
            Do not enter ITAR-controlled data in this portal. Send ITAR-controlled files and information to QP
            separately, outside this portal. File uploads will be disabled for this build sheet.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button onClick={onAcknowledge}>
            Acknowledge
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
