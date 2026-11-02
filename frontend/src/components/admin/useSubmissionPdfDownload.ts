// Opens a submission's PDF in a new tab, through authFetch (so the
// route's own error body is readable and shows in the dialog's error
// alert) and a blob: URL (temporary, browser-side only - nothing is
// persisted server-side for this). The tab is opened synchronously, before
// the fetch, so browsers still treat it as a direct result of the click
// and do not block it as a popup; its location is set to the blob once the
// PDF is ready. If the tab could not be opened (blocked anyway), falls
// back to a normal file download so the user still gets the PDF.
import { useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';

export type PdfCopy = 'customer' | 'internal';

// Generous enough for a slow connection to finish loading the tab before
// the blob backing it is freed; the tab has its own copy once loaded.
const REVOKE_AFTER_MS = 60_000;

function filenameFrom(response: Response, copy: PdfCopy): string {
  const match = response.headers.get('content-disposition')?.match(/filename="([^"]+)"/);
  return match ? match[1] : `${copy}.pdf`;
}

function triggerDownload(blob: Blob, filename: string): void {
  const objectUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = objectUrl;
  link.download = filename;
  link.style.display = 'none';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(objectUrl);
}

export function useSubmissionPdfDownload(submissionId: string) {
  const [downloading, setDownloading] = useState<PdfCopy | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function download(copy: PdfCopy) {
    setError(null);
    setDownloading(copy);
    const tab = window.open('', '_blank');

    try {
      const query = copy === 'internal' ? '?copy=internal' : '';
      const response = await authFetch(`/api/submissions/${submissionId}/pdf${query}`);

      if (!response.ok) {
        tab?.close();
        const body = await response.json().catch(() => null);
        setError(body?.error || 'Could not open the PDF. Try again.');
        return;
      }

      const blob = await response.blob();
      const objectUrl = URL.createObjectURL(blob);

      if (tab) {
        tab.location.href = objectUrl;
      } else {
        triggerDownload(blob, filenameFrom(response, copy));
      }

      setTimeout(() => URL.revokeObjectURL(objectUrl), REVOKE_AFTER_MS);
    } catch {
      tab?.close();
      setError('Could not open the PDF. Try again.');
    } finally {
      setDownloading(null);
    }
  }

  return { download, downloading, error };
}
