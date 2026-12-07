// Maps between a submission_pdfs row and a StoredPdfRecord. The row is
// parsed with Zod so a malformed row reads as "no stored copy" upstream
// instead of serving a file under the wrong revision.
import { z } from 'zod';
import type { StoredPdfRecord } from './types';

export const storedPdfRowSchema = z.object({
  build_sheet_id: z.string(),
  copy: z.enum(['customer', 'internal']),
  storage_path: z.string().min(1),
  sheet_version: z.number().int(),
  sheet_updated_at: z.string(),
  internal_version: z.number().int().nullable(),
  generated_at: z.string(),
});

export type StoredPdfRow = z.infer<typeof storedPdfRowSchema>;

export function recordFromRow(row: unknown): StoredPdfRecord {
  const parsed = storedPdfRowSchema.parse(row);
  return {
    submissionId: parsed.build_sheet_id,
    copy: parsed.copy,
    path: parsed.storage_path,
    revision: {
      sheetVersion: parsed.sheet_version,
      sheetUpdatedAt: parsed.sheet_updated_at,
      internalVersion: parsed.internal_version,
    },
    generatedAt: parsed.generated_at,
  };
}

export function rowFromRecord(record: StoredPdfRecord): StoredPdfRow {
  return {
    build_sheet_id: record.submissionId,
    copy: record.copy,
    storage_path: record.path,
    sheet_version: record.revision.sheetVersion,
    sheet_updated_at: record.revision.sheetUpdatedAt,
    internal_version: record.revision.internalVersion,
    generated_at: record.generatedAt,
  };
}
