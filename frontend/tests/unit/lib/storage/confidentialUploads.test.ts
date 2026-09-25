import { describe, it, expect, vi, beforeEach } from 'vitest';

const { authFetch } = vi.hoisted(() => ({ authFetch: vi.fn() }));
vi.mock('@/lib/db/authFetch', () => ({ authFetch }));

import { uploadConfidentialFile } from '@/lib/storage/confidentialUploads';

const file = new File(['x'], 'd.pdf', { type: 'application/pdf' });
const reply = (status: number, body: unknown) =>
  new Response(typeof body === 'string' ? body : JSON.stringify(body), { status });

describe('uploadConfidentialFile', () => {
  beforeEach(() => vi.clearAllMocks());

  it('posts the file to the encrypting upload route', async () => {
    authFetch.mockResolvedValue(reply(200, { path: 'p', name: 'd.pdf', size: 1, encrypted: true }));

    expect(await uploadConfidentialFile('f1', 'die drawing', file)).toEqual({ path: 'p', name: 'd.pdf', size: 1, encrypted: true });

    const [url, init] = authFetch.mock.calls[0];
    expect(url).toBe('/api/forms/f1/files?field=die%20drawing');
    expect(init.method).toBe('POST');
    expect((init.body as FormData).get('file')).toBeInstanceOf(File);
  });

  it('surfaces the server error message', async () => {
    authFetch.mockResolvedValue(reply(413, { error: 'File must be 25 MB or smaller' }));
    await expect(uploadConfidentialFile('f1', 'd', file)).rejects.toThrow('File must be 25 MB or smaller');
  });

  it('falls back to a generic message when the reply is not JSON', async () => {
    authFetch.mockResolvedValue(reply(502, 'Bad gateway'));
    await expect(uploadConfidentialFile('f1', 'd', file)).rejects.toThrow('Failed to upload file');
  });
});
