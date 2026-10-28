// Edit dialog for a single submission - status + review notes, with the
// optimistic-concurrency-control fields (#10) and the required edit reason
// and version history that #45 (QP team editing) calls for.

import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Eyebrow } from '@/components/ui/eyebrow';
import { StatusMark } from '@/components/admin/StatusMark';
import { isoDateTime } from '@/lib/format/isoDate';
import { cn } from '@/lib/utils';
import { SubmissionVersionHistory } from '@/components/admin/SubmissionVersionHistory';
import { SubmissionFormData } from '@/components/admin/SubmissionFormData';
import { SubmissionEditFields } from '@/components/admin/SubmissionEditFields';
import { SubmissionConflictPanel } from '@/components/admin/SubmissionConflictPanel';
import { useSubmissionDetail } from '@/components/admin/useSubmissionDetail';
import { useSubmissionEdit } from '@/components/admin/useSubmissionEdit';
import type { SubmissionWithUser } from '@/lib/submissions/types';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';

interface SubmissionEditDialogProps {
  submission: SubmissionWithUser;
  onClose: () => void;
  onUpdated: (updated: SubmissionWithUser) => void;
  onConflict?: (latest: SubmissionWithUser) => void;
}

export function SubmissionEditDialog({ submission, onClose, onUpdated, onConflict }: SubmissionEditDialogProps) {
  const edit = useSubmissionEdit(submission, onUpdated, onConflict);
  const { detail } = useSubmissionDetail(submission);

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className="border-b border-foreground pb-3">
          <Eyebrow>Submission · <span className="normal-case">{submission.id.slice(0, 8)}</span></Eyebrow>
          <DialogTitle className="text-xl font-semibold">Submission Details</DialogTitle>
        </DialogHeader>

        <div className="min-w-0 space-y-6">
          {edit.error && (
            <Alert variant="destructive">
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

          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
            {[
              { label: 'ID', value: submission.id, mono: true, wide: true },
              { label: 'Client', value: submission.user_email },
              { label: 'Received', value: isoDateTime(submission.created_at), mono: true },
              { label: 'Document', value: formatDocumentReference(submission), mono: true },
              { label: 'Version', value: String(edit.base.version), mono: true },
              { label: 'Current status', value: <StatusMark status={edit.base.status} /> },
            ].map(({ label, value, mono, wide }) => (
              <div key={label} className={cn('min-w-0', wide && 'sm:col-span-2')}>
                <Eyebrow as="dt">{label}</Eyebrow>
                <dd className={cn('mt-0.5 break-all', mono ? 'font-mono text-sm' : 'text-sm')}>{value}</dd>
              </div>
            ))}
          </dl>

          <SubmissionEditFields
            status={edit.status}
            onStatusChange={edit.setStatus}
            reviewNotes={edit.reviewNotes}
            onReviewNotesChange={edit.setReviewNotes}
            editReason={edit.editReason}
            onEditReasonChange={edit.setEditReason}
          />

          <section aria-labelledby="form-data-heading" className="space-y-2">
            <Eyebrow as="h3" id="form-data-heading">Form data</Eyebrow>
            <SubmissionFormData submission={detail} />
          </section>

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
