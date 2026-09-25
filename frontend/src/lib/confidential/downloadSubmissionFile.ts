// Downloads a decrypted confidential file from a submission (staff view).

import { authFetch } from '@/lib/db/authFetch';

export async function downloadSubmissionFile(submissionId: string, key: string, index: number, name: string) {
  const response = await authFetch(
    `/api/submissions/${submissionId}/files?field=${encodeURIComponent(key)}&index=${index}`
  );
  if (!response.ok) throw new Error('Failed to download file');

  const url = URL.createObjectURL(await response.blob());
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
