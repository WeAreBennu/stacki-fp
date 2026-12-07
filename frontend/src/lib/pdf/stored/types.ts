// Shapes for the stored submission PDFs (Phase II, ADR 0001 D4): one PDF per
// copy is rendered on submit, kept in the private submission-pdfs bucket and
// served again while the submission has not changed since.
import type { ModulePins } from '@/lib/flows/types';
import type { PdfCopy } from '../types';

// What a stored copy was rendered from. A copy is current only while all of
// these still match the submission: the sheet version (staff edits), the
// sheet's updated_at (also moves on bulk status changes, which keep the
// version) and, for the internal copy, the internal (QP only) data version.
export interface PdfRevision {
  sheetVersion: number;
  sheetUpdatedAt: string;
  // 0 when no internal data was saved yet; null for the customer copy.
  internalVersion: number | null;
}

export interface StoredPdfRecord {
  submissionId: string;
  copy: PdfCopy;
  path: string;
  revision: PdfRevision;
  generatedAt: string;
}

// The fields of a build_sheets row the renderer and the revision read.
export interface PdfSourceSubmission {
  id: string;
  status: string;
  version: number;
  updated_at: string;
  created_at: string;
  form_data: Record<string, any>;
  module_revisions?: ModulePins | null;
  document_number?: string | null;
  document_revision?: string | null;
  review_notes?: string | null;
  reviewed_by?: string | null;
}

export interface SubmissionPdfStore {
  find(submissionId: string, copy: PdfCopy): Promise<StoredPdfRecord | null>;
  download(path: string): Promise<Uint8Array>;
  save(record: StoredPdfRecord, bytes: Uint8Array): Promise<void>;
}

export interface SubmissionPdfDeps {
  store: SubmissionPdfStore;
  revisionOf(submission: PdfSourceSubmission, copy: PdfCopy): Promise<PdfRevision>;
  render(submission: PdfSourceSubmission, copy: PdfCopy): Promise<Uint8Array>;
  now(): Date;
  report(error: unknown, context: Record<string, unknown>): void;
}
