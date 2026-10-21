// POST /api/forms/create: the kind is optional, defaults to a form, and a
// module can be created by a developer. Document number and revision are
// forwarded when the developer sets them.

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  createFormSchema: vi.fn(),
}));

import { POST } from '@/pages/api/forms/create';
import { createFormSchema } from '@/lib/forms/formService';

const developer = { id: 'dev-1', email: 'dev@example.com', role: 'developer' };
const steps = [{ id: 'step_1', title: 'Step 1', fields: [] }];

function ctx(user: any, body: any) {
  return { locals: { user }, request: { json: async () => body } } as any;
}

const validInput = {
  name: 'New Form',
  version: 1,
  steps,
};

describe('POST /api/forms/create', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(createFormSchema).mockResolvedValue({ id: 'form-1' } as any);
  });

  it('passes kind module through to createFormSchema', async () => {
    const response = await POST(ctx(developer, { name: 'Pkg', kind: 'module', steps }));

    expect(response.status).toBe(201);
    expect(createFormSchema).toHaveBeenCalledWith(expect.objectContaining({ kind: 'module', created_by: 'dev-1' }));
  });

  it('creates a plain form when kind is omitted', async () => {
    await POST(ctx(developer, { name: 'Form', steps }));

    expect(createFormSchema).toHaveBeenCalledWith(expect.objectContaining({ kind: undefined }));
  });

  it('rejects a kind other than form or module', async () => {
    const response = await POST(ctx(developer, { name: 'Flow', kind: 'flow', steps }));

    expect(response.status).toBe(400);
    expect(createFormSchema).not.toHaveBeenCalled();
  });

  it('returns 401/403 for a non-developer', async () => {
    const response = await POST(ctx({ id: 'u1', role: 'client' }, validInput));
    expect([401, 403]).toContain(response.status);
    expect(createFormSchema).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid input', async () => {
    const response = await POST(
      ctx({ id: 'u1', role: 'developer' }, { name: '', version: 1, steps: [] })
    );
    expect(response.status).toBe(400);
    expect(createFormSchema).not.toHaveBeenCalled();
  });

  it('forwards documentNumber and documentRevision to formService', async () => {
    const created = { id: 'form_1', ...validInput, created_at: 't', updated_at: 't', created_by: 'u1' };
    vi.mocked(createFormSchema).mockResolvedValue(created as any);

    const response = await POST(
      ctx(
        { id: 'u1', role: 'developer' },
        { ...validInput, documentNumber: 'FM-1234', documentRevision: 'B' }
      )
    );
    const body = await response.json();

    expect(response.status).toBe(201);
    expect(createFormSchema).toHaveBeenCalledWith(
      expect.objectContaining({ documentNumber: 'FM-1234', documentRevision: 'B', created_by: 'u1' })
    );
    expect(body).toEqual(created);
  });
});
