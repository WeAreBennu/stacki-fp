// Read-only detail view of one of the customer's own submissions (issue
// #13). Deliberately renders only the fields on CustomerSubmission - there
// is no review_notes/reviewed_by prop to render and no version history
// here at all, so there is nothing to accidentally leak.

import { useState } from 'react';
import { Download, MessageSquarePlus, RefreshCw } from 'lucide-react';
import { StatusMark } from '@/components/admin/StatusMark';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import { outlineButton, pageFacts, pageMain, primaryButton } from '@/components/admin/adminStyles';
import type { CustomerSubmission } from '@/lib/submissions/types';
import { formatDocumentReference } from '@/lib/submissions/formatDocumentReference';
import { isoDate } from '@/lib/format/isoDate';
import { authFetch } from '@/lib/db/authFetch';
import { useSubmissionPdfOpen } from './useSubmissionPdfOpen';
import { SubmissionPdfPreview } from './SubmissionPdfPreview';
import { RequestEditDialog } from './RequestEditDialog';
import { MyEditRequestsList } from './MyEditRequestsList';

interface Props {
  submission: CustomerSubmission;
}

export function SubmissionDetailView({ submission }: Props) {
  const [reusing, setReusing] = useState(false);
  const [reuseError, setReuseError] = useState<string | null>(null);
  const [requestingEdit, setRequestingEdit] = useState(false);
  const [editRequestsRefresh, setEditRequestsRefresh] = useState(0);
  const { open: openPdf, opening: openingPdf, error: pdfError } = useSubmissionPdfOpen(submission.reference);

  const handleReuse = async () => {
    setReusing(true);
    setReuseError(null);
    try {
      const response = await authFetch(`/api/submissions/mine/${submission.reference}/reuse`, { method: 'POST' });
      if (!response.ok) throw new Error('Failed to create a new draft from this submission');
      const { formSlug } = await response.json();
      window.location.href = formSlug ? `/forms/${formSlug}` : '/forms';
    } catch (err) {
      setReuseError(err instanceof Error ? err.message : 'Failed to create a new draft');
      setReusing(false);
    }
  };

  return (
    <main className={pageMain}>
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
        <button type="button" onClick={handleReuse} disabled={reusing} className={primaryButton}>
          <RefreshCw aria-hidden="true" />
          {reusing ? 'Creating draft...' : 'Reuse'}
        </button>
        {submission.status === 'submitted' && (
          <button type="button" onClick={() => setRequestingEdit(true)} className={outlineButton}>
            <MessageSquarePlus aria-hidden="true" />
            Request an edit
          </button>
        )}
      </div>

      {pdfError && <p role="alert" className={pageFacts}>{pdfError}</p>}
      {reuseError && <p role="alert" className={pageFacts}>{reuseError}</p>}

      <MyEditRequestsList reference={submission.reference} refreshKey={editRequestsRefresh} />

      <section aria-label="Submitted data" className="space-y-2">
        <h2 className={eyebrow}>Submitted data</h2>
        <SubmissionPdfPreview submission={submission} />
      </section>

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
