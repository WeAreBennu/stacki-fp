// Delete form in the form builder header. DELETE /api/forms/{id} is a
// developer-only soft delete: submissions and revisions stay, the form leaves
// every list. The API refuses (409) the build sheet flow and the modules it uses.

import { useState } from 'react';
import { CircleAlert, Trash2 } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import { authFetch } from '@/lib/db/authFetch';
import { dialogFooter, dialogHeader, dialogTitle } from '@/components/admin/adminStyles';

interface DeleteFormControlProps {
  formId: string;
  formName: string;
}

export function DeleteFormControl({ formId, formName }: DeleteFormControlProps) {
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleDelete = async () => {
    setDeleting(true);
    setError(null);
    const response = await authFetch(`/api/forms/${formId}`, { method: 'DELETE' });
    if (response.ok) {
      window.location.href = '/dev/forms';
      return;
    }
    const body = await response.json().catch(() => ({}));
    setError(body.error || 'Failed to delete the form');
    setDeleting(false);
  };

  return (
    <>
      <Button variant="destructive" onClick={() => setConfirming(true)}>
        <Trash2 className="size-4" aria-hidden="true" />
        Delete form
      </Button>

      {confirming && (
        <Dialog open onOpenChange={(open) => !open && !deleting && setConfirming(false)}>
          <DialogContent className="max-w-md">
            <DialogHeader className={dialogHeader}>
              <p className={eyebrow}>Forms · Delete</p>
              <DialogTitle className={dialogTitle}>Delete this form?</DialogTitle>
            </DialogHeader>
            <DialogDescription className="text-sm text-foreground">
              {formName || 'This form'} will leave the form list and clients will no longer see it. Its
              submissions and revisions are kept.
            </DialogDescription>
            {error && (
              <Alert variant="destructive">
                <CircleAlert className="size-4" aria-hidden="true" />
                <AlertDescription>{error}</AlertDescription>
              </Alert>
            )}
            <DialogFooter className={dialogFooter}>
              <Button variant="outline" onClick={() => setConfirming(false)} disabled={deleting}>
                Cancel
              </Button>
              <Button variant="destructive" onClick={handleDelete} disabled={deleting}>
                {deleting ? 'Deleting...' : 'Delete'}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </>
  );
}
