import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { upload, download } = vi.hoisted(() => ({ upload: vi.fn(), download: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => ({ storage: { from: () => ({ upload, download }) } }),
}));

import { storeConfidentialFile, readConfidentialFile, confidentialFolder } from '@/lib/confidential/confidentialFiles';

const file = new File(['%PDF drawing'], 'die-drawing.pdf', { type: 'application/pdf' });

describe('confidential files', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 6).toString('base64');
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('stores only ciphertext, under a random name that hides the file name', async () => {
    upload.mockResolvedValue({ error: null });

    const ref = await storeConfidentialFile('u1', 'f1', 'drawing', file);

    expect(ref).toMatchObject({ name: 'die-drawing.pdf', size: file.size, type: 'application/pdf', encrypted: true });
    expect(ref.path).toMatch(/^u1\/f1\/drawing\/[0-9a-f-]{36}\.enc$/);
    const [path, body, options] = upload.mock.calls[0];
    expect(path).toBe(ref.path);
    expect(new TextDecoder().decode(body)).not.toContain('PDF');
    expect(options).toEqual({ contentType: 'application/octet-stream', upsert: false });
  });

  it('round-trips a stored file for the same form and field only', async () => {
    upload.mockResolvedValue({ error: null });
    const ref = await storeConfidentialFile('u1', 'f1', 'drawing', file);
    const sealed = upload.mock.calls[0][1] as Uint8Array<ArrayBuffer>;
    download.mockResolvedValue({ data: new Blob([sealed]), error: null });

    expect(new TextDecoder().decode(await readConfidentialFile(ref, 'f1', 'drawing'))).toBe('%PDF drawing');
    await expect(readConfidentialFile(ref, 'f1', 'other')).rejects.toThrow();
  });

  it('defaults an unknown file type', async () => {
    upload.mockResolvedValue({ error: null });
    const ref = await storeConfidentialFile('u1', 'f1', 'd', new File(['x'], 'x'));
    expect(ref.type).toBe('application/octet-stream');
  });

  it('reports storage failures', async () => {
    upload.mockResolvedValue({ error: { message: 'bucket full' } });
    await expect(storeConfidentialFile('u1', 'f1', 'd', file)).rejects.toThrow('Failed to store file: bucket full');
    download.mockResolvedValue({ data: null, error: { message: 'missing' } });
    await expect(readConfidentialFile({ path: 'p', name: 'n', size: 1 }, 'f1', 'd')).rejects.toThrow('Failed to read file: missing');
    download.mockResolvedValue({ data: null, error: null });
    await expect(readConfidentialFile({ path: 'p', name: 'n', size: 1 }, 'f1', 'd')).rejects.toThrow('Failed to read file: empty');
  });

  it('names the folder a user may store a field upload in', () => {
    expect(confidentialFolder('u1', 'f1', 'd')).toBe('u1/f1/d/');
  });
});
