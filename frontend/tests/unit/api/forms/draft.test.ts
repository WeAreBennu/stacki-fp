import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getDraft: vi.fn(),
  getFormSchema: vi.fn(),
  saveDraft: vi.fn(),
}));

vi.mock('@/lib/forms/permissionsService', () => ({
  ensureFormAccess: vi.fn(),
}));

vi.mock('@/lib/flows/flowWriteResponses', () => ({
  saveFlowDraftResponse: vi.fn(),
}));

import { GET, POST } from '@/pages/api/forms/[id]/draft';
import { saveFlowDraftResponse } from '@/lib/flows/flowWriteResponses';
import { getDraft, getFormSchema, saveDraft } from '@/lib/forms/formService';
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

function ctx(user: any, body?: any) {
  return {
    locals: { user },
    params: { id: 'form_1' },
    request: body !== undefined ? { json: async () => body } : undefined,
  } as any;
}

describe('GET /api/forms/[id]/draft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(ensureFormAccess).mockResolvedValue(null);
  });

  it('returns 401 when unauthenticated', async () => {
    const response = await GET(ctx(null));
    expect(response.status).toBe(401);
  });

  it('returns the draft for an authenticated user', async () => {
    vi.mocked(getDraft).mockResolvedValue({ id: 'draft-1' } as any);
    const response = await GET(ctx({ id: 'u1', role: 'developer' }));
    expect(response.status).toBe(200);
  });

  it('returns 403 for a client without a form_permissions grant', async () => {
    vi.mocked(ensureFormAccess).mockResolvedValue(new Response(null, { status: 403 }));

    const response = await GET(ctx({ id: 'u1', role: 'client' }));

    expect(response.status).toBe(403);
    expect(getDraft).not.toHaveBeenCalled();
  });

  it('returns 404 for a deleted form before the access check', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(null);

    const response = await GET(ctx({ id: 'u1', role: 'client' }));

    expect(response.status).toBe(404);
    expect(ensureFormAccess).not.toHaveBeenCalled();
    expect(getDraft).not.toHaveBeenCalled();
  });
});

describe('POST /api/forms/[id]/draft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ensureFormAccess).mockResolvedValue(null);
  });

  it('returns 401 when unauthenticated', async () => {
    const response = await POST(ctx(null, { data: {} }));
    expect(response.status).toBe(401);
  });

  it('returns 404 when the form schema does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(null);
    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: {} }));
    expect(response.status).toBe(404);
  });

  it('returns 403 for a client without a form_permissions grant', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(ensureFormAccess).mockResolvedValue(new Response(null, { status: 403 }));

    const response = await POST(ctx({ id: 'u1', role: 'client' }, { data: {} }));

    expect(response.status).toBe(403);
    expect(saveDraft).not.toHaveBeenCalled();
  });

  it('allows a partial draft missing required fields (drafts are WIP)', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(saveDraft).mockResolvedValue({ id: 'draft-1' } as any);

    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: {} } }));

    expect(response.status).toBe(200);
    expect(saveDraft).toHaveBeenCalled();
  });

  it('rejects a draft containing a field id that does not exist in the schema', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);

    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { made_up: 'x' } } }));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.details['step_1.made_up']).toBeDefined();
    expect(saveDraft).not.toHaveBeenCalled();
  });

  it('hands a flow form to the build sheet draft save', async () => {
    const flow = { ...schema, kind: 'flow' };
    vi.mocked(getFormSchema).mockResolvedValue(flow);
    vi.mocked(saveFlowDraftResponse).mockResolvedValue(new Response('flow'));
    const body = { data: {}, position: { section: 'start', step: 0 }, pins: {} };

    const response = await POST(ctx({ id: 'u1', role: 'client' }, body));

    expect(saveFlowDraftResponse).toHaveBeenCalledWith(flow, { id: 'u1', role: 'client' }, body);
    expect(await response.text()).toBe('flow');
    expect(saveDraft).not.toHaveBeenCalled();
  });
});
