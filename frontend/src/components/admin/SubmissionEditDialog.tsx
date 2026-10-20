// Edit dialog for a single submission - status + review notes, with the
// optimistic-concurrency-control fields (#10) and the required edit reason
// and version history that #45 (QP team editing) calls for.

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SubmissionVersionHistory } from '@/components/admin/SubmissionVersionHistory';
import { SubmissionFormData } from '@/components/admin/SubmissionFormData';
import { SubmissionEditFields } from '@/components/admin/SubmissionEditFields';
import { SubmissionConflictPanel } from '@/components/admin/SubmissionConflictPanel';
import { useSubmissionDetail } from '@/components/admin/useSubmissionDetail';
import { useSubmissionEdit } from '@/components/admin/useSubmissionEdit';
import { ItarBanner } from '@/components/confidential/ItarBanner';
import type { SubmissionWithUser, SubmissionStatus } from '@/lib/submissions/types';

export function getStatusColor(status: SubmissionStatus) {
  switch (status) {
    case 'draft':
      return 'bg-gray-100 text-gray-800';
    case 'submitted':
      return 'bg-blue-100 text-blue-800';
    case 'under_review':
      return 'bg-yellow-100 text-yellow-800';
    case 'approved':
      return 'bg-green-100 text-green-800';
    case 'rejected':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

interface SubmissionEditDialogProps {
  submission: SubmissionWithUser;
  onClose: () => void;
  onUpdated: (updated: SubmissionWithUser) => void;
}

export function SubmissionEditDialog({ submission, onClose, onUpdated }: SubmissionEditDialogProps) {
  const edit = useSubmissionEdit(submission, onUpdated);
  const { detail, error: detailError } = useSubmissionDetail(submission);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submission Details</DialogTitle>
        </DialogHeader>

        <div className="min-w-0 space-y-6">
          {detail?.itar_marking && <ItarBanner marking={detail.itar_marking} />}

          {edit.error && (
            <Alert className="bg-red-50 border-red-200 text-red-900">
              <AlertDescription>{edit.error}</AlertDescription>
            </Alert>
          )}

          {edit.conflict && (
            <SubmissionConflictPanel
              latest={edit.conflict}
              saving={edit.saving}
              onReload={edit.handleReload}
              onOverwrite={edit.handleOverwrite}
              onKeepEditing={edit.handleKeepEditing}
            />
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>ID</Label>
              <p className="font-mono text-sm">{submission.id}</p>
            </div>
            <div>
              <Label>User</Label>
              <p>{submission.user_email}</p>
              <p className="text-sm text-gray-500">{submission.user_role}</p>
            </div>
            <div>
              <Label>Created</Label>
              <p>{new Date(submission.created_at).toLocaleString()}</p>
            </div>
            <div>
              <Label>Version</Label>
              <p>{edit.base.version}</p>
            </div>
          </div>

          <SubmissionEditFields
            status={edit.status}
            onStatusChange={edit.setStatus}
            reviewNotes={edit.reviewNotes}
            onReviewNotesChange={edit.setReviewNotes}
            editReason={edit.editReason}
            onEditReasonChange={edit.setEditReason}
          />

          <div>
            <Label className="mb-2 block">Form Data</Label>
            {detail ? (
              <SubmissionFormData submission={detail} />
            ) : detailError ? (
              <p role="alert" className="text-sm text-red-700">{detailError}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Loading form data...</p>
            )}
          </div>

          <SubmissionVersionHistory submissionId={submission.id} />
        </div>

        <DialogFooter className="pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={edit.handleSave} disabled={edit.saving}>
            {edit.saving ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
