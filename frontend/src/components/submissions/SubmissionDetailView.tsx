// Read-only detail view of one of the customer's own submissions (issue
// #13). Deliberately renders only the fields on CustomerSubmission - there
// is no review_notes/reviewed_by prop to render and no version history
// here at all, so there is nothing to accidentally leak.

import { useState } from 'react';
import { ArrowLeft, Copy, Download, MessageSquarePlus } from 'lucide-react';
import { StatusMark } from '@/components/admin/StatusMark';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { outlineButton, pageFacts, pageMain, primaryButton } from '@/components/admin/adminStyles';
import type { CustomerSubmission } from '@/lib/submissions/types';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import { isoDate } from '@/lib/format/isoDate';
import { useSubmissionPdfOpen } from './useSubmissionPdfOpen';
import { SubmissionPdfPreview } from './SubmissionPdfPreview';
import { RequestEditDialog } from './RequestEditDialog';
import { MyEditRequestsList } from './MyEditRequestsList';
import { ReplaceDraftDialog } from './ReplaceDraftDialog';
import { useDuplicateSubmission } from '@/lib/submissions/useDuplicateSubmission';

interface Props {
  submission: CustomerSubmission;
}

export function SubmissionDetailView({ submission }: Props) {
  const [requestingEdit, setRequestingEdit] = useState(false);
  const [editRequestsRefresh, setEditRequestsRefresh] = useState(0);
  const { open: openPdf, opening: openingPdf, error: pdfError } = useSubmissionPdfOpen(submission.reference);

  const duplicate = useDuplicateSubmission(submission.reference, (formSlug) => {
    window.location.href = `/forms/${formSlug}`;
  });

  return (
    <main className={pageMain}>
      <a
        href="/submissions"
        className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft aria-hidden="true" className="size-4" />
        Back to submissions
      </a>
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Submission</p>
          <h1 className={pageTitle}>{formatDocumentReference(submission)}</h1>
        </div>
        <StatusMark status={submission.status} />
      </header>

      <dl className="grid max-w-xl grid-cols-[auto_1fr] gap-x-4 gap-y-2 text-sm">
        <dt className={eyebrow}>Reference</dt>
        <dd className="font-mono">{submission.reference}</dd>
        <dt className={eyebrow}>Received</dt>
        <dd>{isoDate(submission.created_at)}</dd>
        <dt className={eyebrow}>Last updated</dt>
        <dd>{isoDate(submission.updated_at)}</dd>
      </dl>

      <div className="flex flex-wrap gap-3">
        <button type="button" onClick={openPdf} disabled={openingPdf} className={outlineButton}>
          <Download aria-hidden="true" />
          {openingPdf ? 'Opening PDF...' : 'Download PDF'}
        </button>
        <button type="button" onClick={duplicate.duplicate} disabled={duplicate.duplicating} className={primaryButton}>
          <Copy aria-hidden="true" />
          {duplicate.duplicating ? 'Creating draft...' : 'Duplicate'}
        </button>
        {submission.status === 'submitted' && (
          <button type="button" onClick={() => setRequestingEdit(true)} className={outlineButton}>
            <MessageSquarePlus aria-hidden="true" />
            Request an edit
          </button>
        )}
      </div>

      <p className="text-sm text-muted-foreground">
        {submission.status === 'submitted'
          ? 'Submitted build sheets are locked for review. Use Request an edit to ask the QP team for changes, or Duplicate to start a new draft.'
          : 'This submission is locked and can no longer be edited. Contact your sales rep or Duplicate it to start a new build sheet.'}
      </p>

      {pdfError && <p role="alert" className={pageFacts}>{pdfError}</p>}
      {duplicate.error && <p role="alert" className={pageFacts}>{duplicate.error}</p>}

      <MyEditRequestsList reference={submission.reference} refreshKey={editRequestsRefresh} />

      <section aria-label="Submitted data" className="space-y-2">
        <h2 className={eyebrow}>Submitted data</h2>
        <SubmissionPdfPreview submission={submission} />
      </section>

      {duplicate.confirmingReplace && (
        <ReplaceDraftDialog onReplace={duplicate.replace} onCancel={duplicate.cancelReplace} />
      )}

      {requestingEdit && (
        <RequestEditDialog
          reference={submission.reference}
          onClose={() => {
            setRequestingEdit(false);
            setEditRequestsRefresh((n) => n + 1);
          }}
        />
      )}
    </main>
  );
}
