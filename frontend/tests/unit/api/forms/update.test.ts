import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  updateFormSchema: vi.fn(),
}));

import { PUT } from '@/pages/api/forms/[id]/update';
import { updateFormSchema } from '@/lib/forms/formService';

function ctx(user: any, body: any) {
  return {
    locals: { user },
    params: { id: 'form_1' },
    request: { json: async () => body },
  } as any;
}

const validInput = {
  name: 'Updated Form',
  version: 2,
  steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
};

describe('PUT /api/forms/[id]/update', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401/403 for a non-developer', async () => {
    const response = await PUT(ctx({ id: 'u1', role: 'client' }, validInput));
    expect([401, 403]).toContain(response.status);
    expect(updateFormSchema).not.toHaveBeenCalled();
  });

  it('returns 400 for invalid input', async () => {
    const response = await PUT(
      ctx({ id: 'u1', role: 'developer' }, { name: '', version: 1, steps: [] })
    );
    expect(response.status).toBe(400);
    expect(updateFormSchema).not.toHaveBeenCalled();
  });

  it('actually persists the update via formService, not a fake response', async () => {
    const updated = { id: 'form_1', ...validInput, created_at: 't', updated_at: 't2', created_by: 'u1' };
    vi.mocked(updateFormSchema).mockResolvedValue(updated as any);

    const response = await PUT(ctx({ id: 'u1', role: 'developer' }, validInput));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(updateFormSchema).toHaveBeenCalledWith(
      'form_1',
      expect.objectContaining({ name: 'Updated Form' }),
      expect.objectContaining({ editedBy: 'u1' })
    );
    expect(body).toEqual(updated);
  });

  it('forwards documentNumber and documentRevision to formService', async () => {
    const updated = { id: 'form_1', ...validInput, created_at: 't', updated_at: 't2', created_by: 'u1' };
    vi.mocked(updateFormSchema).mockResolvedValue(updated as any);

    await PUT(
      ctx(
        { id: 'u1', role: 'developer' },
        { ...validInput, documentNumber: 'FM-1234', documentRevision: 'B' }
      )
    );

    expect(updateFormSchema).toHaveBeenCalledWith(
      'form_1',
      expect.objectContaining({ documentNumber: 'FM-1234', documentRevision: 'B' }),
      expect.anything()
    );
  });
});
