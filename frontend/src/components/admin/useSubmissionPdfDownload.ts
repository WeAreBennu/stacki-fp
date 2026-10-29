// Downloads a submission's PDF through authFetch (so the route's own
// error body is readable and shows in the dialog's error alert, rather
// than a target="_blank" tab popping up raw JSON with the submission's
// id in the address bar).
import { useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';

export type PdfCopy = 'customer' | 'internal';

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
    try {
      const query = copy === 'internal' ? '?copy=internal' : '';
      const response = await authFetch(`/api/submissions/${submissionId}/pdf${query}`);

      if (!response.ok) {
        const body = await response.json().catch(() => null);
        setError(body?.error || 'Could not download the PDF. Try again.');
        return;
      }

      triggerDownload(await response.blob(), filenameFrom(response, copy));
    } catch {
      setError('Could not download the PDF. Try again.');
    } finally {
      setDownloading(null);
    }
  }

  return { download, downloading, error };
}
