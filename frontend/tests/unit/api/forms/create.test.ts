// POST /api/forms/create: the kind is optional, defaults to a form, and a
// module can be created by a developer.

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
});
