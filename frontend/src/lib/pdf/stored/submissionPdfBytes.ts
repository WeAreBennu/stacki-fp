// The one way to get a submission's PDF bytes (ADR 0001 D4). Serves the copy
// stored on submit while it is still current; otherwise (older submission,
// storage failure, or a staff edit since) renders on request and, best
// effort, refreshes the stored copy. Storage problems are reported, never
// thrown: only a failed render fails the call.
import type { PdfCopy } from '../types';
import { storedPdfIsCurrent } from './storedPdfIsCurrent';
import { storedPdfPath } from './storedPdfPath';
import type { PdfRevision, PdfSourceSubmission, SubmissionPdfDeps } from './types';

async function readCurrent(
  deps: SubmissionPdfDeps,
  submissionId: string,
  copy: PdfCopy,
  revision: PdfRevision,
): Promise<Uint8Array | null> {
  try {
    const stored = await deps.store.find(submissionId, copy);
    if (!stored || !storedPdfIsCurrent(stored, revision)) return null;
    return await deps.store.download(stored.path);
  } catch (error) {
    deps.report(error, { submissionId, copy, step: 'read stored PDF' });
    return null;
  }
}

async function storeQuietly(
  deps: SubmissionPdfDeps,
  submissionId: string,
  copy: PdfCopy,
  revision: PdfRevision,
  bytes: Uint8Array,
): Promise<void> {
  const record = {
    submissionId,
    copy,
    path: storedPdfPath(submissionId, copy),
    revision,
    generatedAt: deps.now().toISOString(),
  };
  try {
    await deps.store.save(record, bytes);
  } catch (error) {
    deps.report(error, { submissionId, copy, step: 'store PDF' });
  }
}

export async function submissionPdfBytes(
  deps: SubmissionPdfDeps,
  submission: PdfSourceSubmission,
  copy: PdfCopy,
): Promise<Uint8Array> {
  const revision = await deps.revisionOf(submission, copy);
  const stored = await readCurrent(deps, submission.id, copy, revision);
  if (stored) return stored;

  const bytes = await deps.render(submission, copy);
  await storeQuietly(deps, submission.id, copy, revision, bytes);
  return bytes;
}
