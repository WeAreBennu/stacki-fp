import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  createFormSchema: vi.fn(),
}));

import { POST } from '@/pages/api/forms/create';
import { createFormSchema } from '@/lib/forms/formService';

function ctx(user: any, body: any) {
  return {
    locals: { user },
    request: { json: async () => body },
  } as any;
}

const validInput = {
  name: 'New Form',
  version: 1,
  steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
};

describe('POST /api/forms/create', () => {
  beforeEach(() => {
    vi.clearAllMocks();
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
