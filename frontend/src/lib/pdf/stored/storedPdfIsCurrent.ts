// Decides whether a stored PDF may be served as is: it exists and was
// rendered from exactly the submission state the caller sees now.
import type { PdfRevision, StoredPdfRecord } from './types';

function sameInstant(a: string, b: string): boolean {
  return Date.parse(a) === Date.parse(b);
}

export function storedPdfIsCurrent(stored: StoredPdfRecord | null, current: PdfRevision): boolean {
  if (!stored) return false;
  const rendered = stored.revision;
  return (
    rendered.sheetVersion === current.sheetVersion &&
    sameInstant(rendered.sheetUpdatedAt, current.sheetUpdatedAt) &&
    rendered.internalVersion === current.internalVersion
  );
}
