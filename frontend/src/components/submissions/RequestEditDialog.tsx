// "Request an edit" dialog for a customer's own submission (issue #88).
// Only rendered while the submission is still 'submitted' - the API and
// RLS also enforce this, this is purely the UX for the obvious case.

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { eyebrow } from '@/components/ui/traveler';
import { useRequestEdit } from '@/lib/editRequests/useRequestEdit';

interface RequestEditDialogProps {
  reference: string;
  initialMessage?: string;
  onClose: () => void;
}

export function RequestEditDialog({ reference, initialMessage, onClose }: RequestEditDialogProps) {
  const edit = useRequestEdit(reference, initialMessage);

  // The dialog's `open` prop is a literal `true` (controlled by the parent
  // rendering it or not), so the library only ever calls this to close it.
  const handleClose = () => {
    edit.reset();
    onClose();
  };

  return (
    <Dialog open onOpenChange={handleClose}>
      <DialogContent>
        <DialogHeader>
          <p className={eyebrow}>Submission</p>
          <DialogTitle>Request an edit</DialogTitle>
        </DialogHeader>

        {edit.submitted ? (
          <p className="text-sm">
            Your request has been sent to the QP team. You can see its status on this page.
          </p>
        ) : (
          <div className="space-y-2">
            <Label htmlFor="edit-request-message">What should change?</Label>
            <Textarea
              id="edit-request-message"
              value={edit.message}
              onChange={(e) => edit.setMessage(e.target.value)}
              aria-invalid={edit.error ? true : undefined}
              aria-describedby={edit.error ? 'edit-request-error' : undefined}
              rows={4}
            />
            {edit.error && (
              <p id="edit-request-error" role="alert" className="text-sm text-destructive">
                {edit.error}
              </p>
            )}
          </div>
        )}

        <DialogFooter>
          {edit.submitted ? (
            <Button onClick={() => handleClose()}>Close</Button>
          ) : (
            <>
              <Button variant="outline" onClick={() => handleClose()}>
                Cancel
              </Button>
              <Button onClick={edit.submit} disabled={edit.submitting}>
                {edit.submitting ? 'Sending...' : 'Send request'}
              </Button>
            </>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
