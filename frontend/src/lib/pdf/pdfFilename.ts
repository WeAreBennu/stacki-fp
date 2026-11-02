// Download filename for a submission PDF. Never the database id (AGENTS.md):
// built from the document number when the submission has one.
export function pdfFilename(documentNumber: string | null, copy: 'customer' | 'internal'): string {
  const base = documentNumber
    ? documentNumber.trim().replace(/[^a-zA-Z0-9-]+/g, '-').replace(/^-+|-+$/g, '')
    : 'build-sheet';
  return `${base}-${copy}.pdf`;
}
