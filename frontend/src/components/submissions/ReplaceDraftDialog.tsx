// Asks before duplicating a submission replaces the customer's build sheet
// draft in progress (one draft per user, Phase II SOW 3b).

import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { eyebrow } from '@/components/ui/traveler';

interface ReplaceDraftDialogProps {
  onReplace: () => void;
  onCancel: () => void;
}

export function ReplaceDraftDialog({ onReplace, onCancel }: ReplaceDraftDialogProps) {
  // Rendered only while asking, so the library only calls this to close it.
  return (
    <Dialog open onOpenChange={onCancel}>
      <DialogContent>
        <DialogHeader>
          <p className={eyebrow}>Duplicate</p>
          <DialogTitle>Replace your draft?</DialogTitle>
          <DialogDescription>
            You already have a build sheet draft in progress. Duplicating this submission replaces
            that draft, and its answers cannot be recovered.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => onCancel()}>
            Keep my draft
          </Button>
          <Button onClick={() => onReplace()}>Replace draft</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
