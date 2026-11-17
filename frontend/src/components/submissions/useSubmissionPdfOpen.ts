// Opens a customer's own submission PDF in a new tab via a blob: URL,
// the same way the admin panel does (useSubmissionPdfDownload) - a plain
// <a href> would force a download instead of letting the browser preview
// it. The tab opens synchronously, before the fetch, so it is not blocked
// as a popup; its location is set to the blob once the PDF is ready.
import { useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';

const REVOKE_AFTER_MS = 60_000;

function filenameFrom(response: Response): string {
  const match = response.headers.get('content-disposition')?.match(/filename="([^"]+)"/);
  return match ? match[1] : 'submission.pdf';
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

export function useSubmissionPdfOpen(reference: string) {
  const [opening, setOpening] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function open() {
    setError(null);
    setOpening(true);
    const tab = window.open('', '_blank');

    try {
      const response = await authFetch(`/api/submissions/mine/${reference}/pdf`);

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
        triggerDownload(blob, filenameFrom(response));
      }

      setTimeout(() => URL.revokeObjectURL(objectUrl), REVOKE_AFTER_MS);
    } catch {
      tab?.close();
      setError('Could not open the PDF. Try again.');
    } finally {
      setOpening(false);
    }
  }

  return { open, opening, error };
}
