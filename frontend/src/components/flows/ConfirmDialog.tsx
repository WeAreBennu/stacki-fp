// Confirm dialog for destructive or irreversible flow actions.
// Escape and closing the dialog count as cancel.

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

interface ConfirmDialogProps {
  open: boolean;
  message: string;
  confirmLabel: string;
  onConfirm(): void;
  onCancel(): void;
}

// The title is the specific question ("Remove Overmold 1?"); anything after it is the description.
function splitQuestion(message: string): { question: string; detail: string } {
  const end = message.indexOf('?');
  if (end === -1 || end === message.length - 1) return { question: message, detail: '' };
  return { question: message.slice(0, end + 1), detail: message.slice(end + 1).trim() };
}

export function ConfirmDialog({ open, message, confirmLabel, onConfirm, onCancel }: ConfirmDialogProps) {
  const { question, detail } = splitQuestion(message);
  return (
    // This dialog has no trigger, so its only open-state change is a close request.
    <Dialog open={open} onOpenChange={() => onCancel()}>
      <DialogContent>
        <DialogHeader>
          <p className={eyebrow}>{`Build sheet · ${confirmLabel}`}</p>
          <DialogTitle>{question}</DialogTitle>
          {detail && <DialogDescription>{detail}</DialogDescription>}
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Cancel
          </Button>
          <Button variant="destructive" onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
