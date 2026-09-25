import { describe, it, expect, vi, beforeEach } from 'vitest';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { downloadSubmissionFile } from '@/lib/confidential/downloadSubmissionFile';

describe('downloadSubmissionFile', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
  });

  it('fetches the decrypted file and saves it under its name', async () => {
    authFetch.mockResolvedValue(new Response('PDF', { status: 200 }));
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});

    await downloadSubmissionFile('s1', 'die.drawing', 1, 'd.pdf');

    expect(authFetch).toHaveBeenCalledWith('/api/submissions/s1/files?field=die.drawing&index=1');
    expect(click).toHaveBeenCalled();
    expect(URL.revokeObjectURL).toHaveBeenCalledWith('blob:x');
  });

  it('throws when the download is refused', async () => {
    authFetch.mockResolvedValue(new Response('{}', { status: 404 }));
    await expect(downloadSubmissionFile('s1', 'a.b', 0, 'x')).rejects.toThrow('Failed to download file');
  });
});
