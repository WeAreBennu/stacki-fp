import { describe, it, expect, vi, beforeEach } from 'vitest';

const { getFormSchema, ensureFormAccess, storeConfidentialFile } = vi.hoisted(() => ({
  getFormSchema: vi.fn(),
  ensureFormAccess: vi.fn(),
  storeConfidentialFile: vi.fn(),
}));
vi.mock('@/lib/forms/formService', () => ({ getFormSchema }));
vi.mock('@/lib/forms/permissionsService', () => ({ ensureFormAccess }));
vi.mock('@/lib/confidential/confidentialFiles', () => ({ storeConfidentialFile, MAX_CONFIDENTIAL_FILE_BYTES: 10 }));

import { POST } from '@/pages/api/forms/[id]/files';

const schema = {
  id: 'f1',
  steps: [{ id: 's', title: 'S', fields: [
    { id: 'drawing', type: 'file', label: 'Drawing', confidential: true },
    { id: 'photo', type: 'file', label: 'Photo' },
    { id: 'spec', type: 'text', label: 'Spec', confidential: true },
  ] }],
};
const client = { id: 'u1', email: 'c@x.y', role: 'client', usPerson: false };

function ctx(user: unknown, field: string | null, file?: File | null) {
  const body = new FormData();
  if (file) body.set('file', file);
  const url = new URL(`http://localhost/api/forms/f1/files${field ? `?field=${field}` : ''}`);
  return { locals: { user }, params: { id: 'f1' }, url, request: new Request(url, { method: 'POST', body }) } as any;
}

const pdf = () => new File(['12345'], 'd.pdf', { type: 'application/pdf' });

describe('POST /api/forms/[id]/files', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    getFormSchema.mockResolvedValue(schema);
    ensureFormAccess.mockResolvedValue(null);
  });

  it('requires sign-in, a field, a form and access', async () => {
    expect((await POST(ctx(null, 'drawing', pdf()))).status).toBe(401);
    expect((await POST(ctx(client, null, pdf()))).status).toBe(400);
    getFormSchema.mockResolvedValueOnce(null);
    expect((await POST(ctx(client, 'drawing', pdf()))).status).toBe(404);
    ensureFormAccess.mockResolvedValueOnce(new Response(null, { status: 403 }));
    expect((await POST(ctx(client, 'drawing', pdf()))).status).toBe(403);
    expect(storeConfidentialFile).not.toHaveBeenCalled();
  });

  it('only accepts confidential file fields', async () => {
    for (const field of ['photo', 'spec', 'missing']) {
      expect((await POST(ctx(client, field, pdf()))).status).toBe(400);
    }
  });

  it('requires a non-empty file within the size limit', async () => {
    expect((await POST(ctx(client, 'drawing'))).status).toBe(400);
    expect((await POST(ctx(client, 'drawing', new File([], 'e.pdf')))).status).toBe(400);
    expect((await POST(ctx(client, 'drawing', new File(['x'.repeat(11)], 'big.pdf')))).status).toBe(413);
  });

  it('stores the file encrypted in the caller\'s folder and returns its reference', async () => {
    storeConfidentialFile.mockResolvedValue({ path: 'p', name: 'd.pdf', size: 5, encrypted: true });
    const response = await POST(ctx(client, 'drawing', pdf()));
    expect(await response.json()).toEqual({ path: 'p', name: 'd.pdf', size: 5, encrypted: true });
    expect(storeConfidentialFile).toHaveBeenCalledWith('u1', 'f1', 'drawing', expect.any(File));
  });

  it('returns 500 without detail when storage fails', async () => {
    storeConfidentialFile.mockRejectedValue(new Error('bucket: secret'));
    const response = await POST(ctx(client, 'drawing', pdf()));
    expect(response.status).toBe(500);
    expect(await response.text()).not.toContain('secret');
  });
});
