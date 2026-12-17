// Edit dialog for a single submission - status + review notes, with the
// optimistic-concurrency-control fields (#10) and the required edit reason
// and version history that #45 (QP team editing) calls for.

import { useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { CircleAlert, Download, Pencil } from 'lucide-react';
import { eyebrow } from '@/components/ui/traveler';
import { alertDestructive, dialogFooter, dialogHeader, dialogTitle, outlineButton, smallButton } from './adminStyles';
import { StatusMark } from '@/components/admin/StatusMark';
import { isoDateTime } from '@/lib/format/isoDate';
import { cn } from '@/lib/utils';
import { SubmissionVersionHistory } from '@/components/admin/SubmissionVersionHistory';
import { EditRequestsPanel } from '@/components/admin/EditRequestsPanel';
import { SubmissionFormData } from '@/components/admin/SubmissionFormData';
import { SubmissionEditFields } from '@/components/admin/SubmissionEditFields';
import { SubmissionConflictPanel } from '@/components/admin/SubmissionConflictPanel';
import { InternalFieldsPanel } from '@/components/admin/InternalFieldsPanel';
import { useSubmissionDetail } from '@/components/admin/useSubmissionDetail';
import { useSubmissionEdit } from '@/components/admin/useSubmissionEdit';
import { useSubmissionFormSchema } from '@/components/admin/useSubmissionFormSchema';
import { useSubmissionPdfDownload } from '@/components/admin/useSubmissionPdfDownload';
import type { SubmissionWithUser } from '@/lib/submissions/types';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';

interface SubmissionEditDialogProps {
  submission: SubmissionWithUser;
  onClose: () => void;
  onUpdated: (updated: SubmissionWithUser) => void;
  onConflict?: (latest: SubmissionWithUser) => void;
  onEditRequestResolved?: () => void;
}

export function SubmissionEditDialog({
  submission,
  onClose,
  onUpdated,
  onConflict,
  onEditRequestResolved,
}: SubmissionEditDialogProps) {
  const isLiveDraft = Boolean(submission.is_live_draft);
  const editFormHref =
    !isLiveDraft && submission.module_revisions && submission.reference
      ? `/admin/submissions/${encodeURIComponent(submission.reference)}/edit`
      : null;
  const edit = useSubmissionEdit(submission, onUpdated, onConflict);
  const { detail } = useSubmissionDetail(submission);
  const { schema } = useSubmissionFormSchema(submission.form_schema_id);
  const pdf = useSubmissionPdfDownload(submission.id);
  const reasonRef = useRef<HTMLTextAreaElement>(null);

  // Save sits at the bottom of a long, scrolling dialog: take the user to the
  // reason field when that is what blocks the save (focus scrolls it into view).
  const handleSave = () => {
    if (edit.needsReason) reasonRef.current?.focus();
    return edit.handleSave();
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>
            {isLiveDraft ? 'Draft' : 'Submission'} · <span className="font-mono normal-case tracking-normal">{submission.id.slice(0, 8)}</span>
          </p>
          <DialogTitle className={dialogTitle}>{isLiveDraft ? 'Draft details' : 'Submission details'}</DialogTitle>
        </DialogHeader>

        <div className="min-w-0 space-y-6">
          {!isLiveDraft && edit.error && (
            <div role="alert" className={alertDestructive}>
              <CircleAlert aria-hidden="true" />
              <span className="min-w-0 flex-1">{edit.error}</span>
            </div>
          )}

          {!isLiveDraft && pdf.error && (
            <div role="alert" className={alertDestructive}>
              <CircleAlert aria-hidden="true" />
              <span className="min-w-0 flex-1">{pdf.error}</span>
            </div>
          )}

          {!isLiveDraft && edit.conflict && (
            <SubmissionConflictPanel
              latest={edit.conflict}
              saving={edit.saving}
              onReload={edit.handleReload}
              onOverwrite={edit.handleOverwrite}
              onKeepEditing={edit.handleKeepEditing}
            />
          )}

          {isLiveDraft && (
            <p className="rounded-md border border-border bg-muted/40 px-4 py-3 text-sm text-muted-foreground">
              This build sheet is still a draft and has not been submitted yet.
            </p>
          )}

          <dl className="grid grid-cols-1 gap-x-6 gap-y-3 sm:grid-cols-3">
            {[
              { label: 'ID', value: submission.id, mono: true, wide: true },
              { label: 'Client', value: submission.user_email },
              { label: isLiveDraft ? 'Last saved' : 'Received', value: isoDateTime(submission.created_at), mono: true },
              { label: 'Document', value: formatDocumentReference(submission), mono: true },
              ...(!isLiveDraft ? [{ label: 'Version', value: String(edit.base.version), mono: true }] : []),
              { label: 'Current status', value: <StatusMark status={edit.base.status} /> },
            ].map(({ label, value, mono, wide }) => (
              <div key={label} className={cn('min-w-0', wide && 'sm:col-span-2')}>
                <dt className={eyebrow}>{label}</dt>
                <dd className={cn('mt-0.5 break-all', mono ? 'font-mono text-sm tabular-nums' : 'text-sm')}>{value}</dd>
              </div>
            ))}
          </dl>

          {!isLiveDraft && (
            <EditRequestsPanel
              submissionId={submission.id}
              defaultExpanded={Boolean(submission.pending_edit_request)}
              onResolved={onEditRequestResolved}
              onUseForEdit={(request) => {
                edit.setEditReason(`Edit request from ${isoDateTime(request.created_at)}: ${request.message}`);
                reasonRef.current?.focus();
              }}
            />
          )}

          {!isLiveDraft && (
            <SubmissionEditFields
              status={edit.status}
              onStatusChange={edit.setStatus}
              reviewNotes={edit.reviewNotes}
              onReviewNotesChange={edit.setReviewNotes}
              editReason={edit.editReason}
              onEditReasonChange={edit.setEditReason}
              editReasonError={edit.reasonError}
              editReasonRef={reasonRef}
            />
          )}

          <section aria-labelledby="form-data-heading" className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <h3 id="form-data-heading" className={eyebrow}>Form data</h3>
              {editFormHref && (
                <a href={editFormHref} className={cn(outlineButton, smallButton)}>
                  <Pencil aria-hidden="true" />
                  Edit form
                </a>
              )}
            </div>
            <SubmissionFormData
              submission={{ ...detail, form_data: edit.formData }}
              editable={!isLiveDraft}
              schema={schema}
              errors={edit.fieldErrors}
              onFieldChange={edit.updateFormField}
              onAnswersChange={edit.setFormData}
            />
          </section>

          {!isLiveDraft && detail.internal && <InternalFieldsPanel submissionId={submission.id} internal={detail.internal} />}

          {!isLiveDraft && <SubmissionVersionHistory submissionId={submission.id} />}
        </div>

        <DialogFooter className={dialogFooter}>
          {!isLiveDraft && (
            <>
              <Button
                variant="outline"
                size="sm"
                onClick={() => pdf.download('customer')}
                disabled={pdf.downloading !== null}
              >
                <Download aria-hidden="true" />
                {pdf.downloading === 'customer' ? 'Downloading...' : 'Download PDF'}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() => pdf.download('internal')}
                disabled={pdf.downloading !== null}
              >
                <Download aria-hidden="true" />
                {pdf.downloading === 'internal' ? 'Downloading...' : 'Download PDF (internal copy)'}
              </Button>
            </>
          )}
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          {!isLiveDraft && (
            <Button onClick={handleSave} disabled={edit.saving}>
              {edit.saving ? 'Saving...' : 'Save'}
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
