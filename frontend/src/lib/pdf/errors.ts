// Thrown by renderSubmissionPdf when generation fails, so callers can
// return a clear error and keep the raw submission data reachable instead
// of a blank screen.
export class PdfGenerationError extends Error {
  constructor(cause: unknown) {
    super('Failed to generate the submission PDF');
    this.name = 'PdfGenerationError';
    this.cause = cause;
  }
}
