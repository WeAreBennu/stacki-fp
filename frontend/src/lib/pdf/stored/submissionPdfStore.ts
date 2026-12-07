// Supabase-backed SubmissionPdfStore: the file in the private submission-pdfs
// bucket, its revision in submission_pdfs. Must be given the service-role
// client; neither the bucket nor the table has a policy for client JWTs.
import type { SupabaseClient } from '@supabase/supabase-js';
import type { PdfCopy } from '../types';
import { recordFromRow, rowFromRecord } from './storedPdfRow';
import { SUBMISSION_PDF_BUCKET } from './storedPdfPath';
import type { StoredPdfRecord, SubmissionPdfStore } from './types';

const TABLE = 'submission_pdfs';

export function createSubmissionPdfStore(db: SupabaseClient): SubmissionPdfStore {
  const bucket = () => db.storage.from(SUBMISSION_PDF_BUCKET);

  return {
    async find(submissionId: string, copy: PdfCopy): Promise<StoredPdfRecord | null> {
      const { data, error } = await db
        .from(TABLE)
        .select('*')
        .eq('build_sheet_id', submissionId)
        .eq('copy', copy)
        .maybeSingle();
      if (error) throw new Error(error.message);
      return data ? recordFromRow(data) : null;
    },

    async download(path: string): Promise<Uint8Array> {
      const { data, error } = await bucket().download(path);
      if (error || !data) throw new Error(error?.message ?? `Stored PDF missing: ${path}`);
      return new Uint8Array(await data.arrayBuffer());
    },

    // File first, then the row: a row never points at a file that was not
    // written. A row left behind by a failed later upload is caught by the
    // revision check and the caller re-renders.
    async save(record: StoredPdfRecord, bytes: Uint8Array): Promise<void> {
      const upload = await bucket().upload(record.path, bytes, {
        contentType: 'application/pdf',
        upsert: true,
      });
      if (upload.error) throw new Error(upload.error.message);

      const { error } = await db
        .from(TABLE)
        .upsert(rowFromRecord(record), { onConflict: 'build_sheet_id,copy' });
      if (error) throw new Error(error.message);
    },
  };
}
