import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
  submitForm: vi.fn(),
}));

vi.mock('@/lib/forms/permissionsService', () => ({
  ensureFormAccess: vi.fn(),
}));

vi.mock('@/lib/flows/flowWriteResponses', () => ({
  submitFlowResponse: vi.fn(),
}));

import { POST } from '@/pages/api/forms/[id]/submit';
import { submitFlowResponse } from '@/lib/flows/flowWriteResponses';
import { getFormSchema, submitForm } from '@/lib/forms/formService';
import { ensureFormAccess } from '@/lib/forms/permissionsService';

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
    vi.mocked(ensureFormAccess).mockResolvedValue(null);
  });

  it('returns 401 when unauthenticated', async () => {
    const response = await POST(ctx(null, { data: {} }));
    expect(response.status).toBe(401);
  });

  it('returns 400 when data is missing', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    const response = await POST(ctx({ id: 'u1', role: 'developer' }, {}));
    expect(response.status).toBe(400);
  });

  it('returns 404 when the form schema does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(null);
    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }));
    expect(response.status).toBe(404);
  });

  it('returns 403 for a client without a form_permissions grant', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(ensureFormAccess).mockResolvedValue(new Response(null, { status: 403 }));

    const response = await POST(ctx({ id: 'u1', role: 'client' }, { data: { step_1: { name: 'Ada' } } }));

    expect(response.status).toBe(403);
    expect(submitForm).not.toHaveBeenCalled();
  });

  it('returns 400 with field errors when the submission fails schema validation', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: {} } }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.details['step_1.name']).toBeDefined();
    expect(submitForm).not.toHaveBeenCalled();
  });

  it('submits with the server-validated (and calculation-corrected) data on success', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');

    const response = await POST(ctx({ id: 'u1', role: 'client' }, { data: { step_1: { name: 'Ada' } } }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.id).toBe('new-id');
    expect(submitForm).toHaveBeenCalledWith({
      form_id: 'form_1',
      user_id: 'u1',
      data: { step_1: { name: 'Ada' } },
    });
  });

  it('hands a flow form to the build sheet submit', async () => {
    const flow = { ...schema, kind: 'flow' };
    vi.mocked(getFormSchema).mockResolvedValue(flow);
    vi.mocked(submitFlowResponse).mockResolvedValue(new Response('flow'));
    const body = { data: {}, pins: {} };

    const response = await POST(ctx({ id: 'u1', role: 'client' }, body));

    expect(submitFlowResponse).toHaveBeenCalledWith(flow, { id: 'u1', role: 'client' }, body);
    expect(await response.text()).toBe('flow');
    expect(submitForm).not.toHaveBeenCalled();
  });
});
