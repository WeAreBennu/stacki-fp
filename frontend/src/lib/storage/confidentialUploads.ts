// Uploads for confidential (ITAR controlled) file fields go through our API,
// which encrypts the file before it reaches storage. The browser never
// writes these to Supabase Storage directly.

import { authFetch } from '@/lib/db/authFetch';
import type { UploadedFileRef } from '@/lib/forms/types';

export async function uploadConfidentialFile(formId: string, fieldId: string, file: File): Promise<UploadedFileRef> {
  const body = new FormData();
  body.set('file', file);

  const response = await authFetch(`/api/forms/${formId}/files?field=${encodeURIComponent(fieldId)}`, {
    method: 'POST',
    body,
  });
  const result = await response.json().catch(() => ({}));

  if (!response.ok) {
    throw new Error(result.error || 'Failed to upload file');
  }

  return result as UploadedFileRef;
}
