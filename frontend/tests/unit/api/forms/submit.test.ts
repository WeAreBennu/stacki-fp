import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
  submitForm: vi.fn(),
}));

import { POST } from '@/pages/api/forms/[id]/submit';
import { getFormSchema, submitForm } from '@/lib/forms/formService';

const schema = {
  id: 'form_1',
  steps: [
    {
      id: 'step_1',
      title: 'Step 1',
      fields: [{ id: 'name', type: 'text', label: 'Name', validation: { required: true } }],
    },
  ],
} as any;

function ctx(user: any, body: any) {
  return {
    locals: { user },
    params: { id: 'form_1' },
    request: { json: async () => body },
  } as any;
}

describe('POST /api/forms/[id]/submit', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns 401 when unauthenticated', async () => {
    const response = await POST(ctx(null, { data: {} }));
    expect(response.status).toBe(401);
  });

  it('returns 400 when data is missing', async () => {
    const response = await POST(ctx({ id: 'u1' }, {}));
    expect(response.status).toBe(400);
  });

  it('returns 404 when the form schema does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(null);
    const response = await POST(ctx({ id: 'u1' }, { data: { step_1: { name: 'Ada' } } }));
    expect(response.status).toBe(404);
  });

  it('returns 400 with field errors when the submission fails schema validation', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    const response = await POST(ctx({ id: 'u1' }, { data: { step_1: {} } }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.details['step_1.name']).toBeDefined();
    expect(submitForm).not.toHaveBeenCalled();
  });

  it('submits with the server-validated (and calculation-corrected) data on success', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');

    const response = await POST(ctx({ id: 'u1' }, { data: { step_1: { name: 'Ada' } } }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.id).toBe('new-id');
    expect(submitForm).toHaveBeenCalledWith({
      form_id: 'form_1',
      user_id: 'u1',
      data: { step_1: { name: 'Ada' } },
    });
  });
});
