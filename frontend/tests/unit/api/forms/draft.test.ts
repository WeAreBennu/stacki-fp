import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getDraft: vi.fn(),
  getFormSchema: vi.fn(),
  saveDraft: vi.fn(),
}));

vi.mock('@/lib/forms/permissionsService', () => ({
  ensureFormAccess: vi.fn(),
}));

import { GET, POST } from '@/pages/api/forms/[id]/draft';
import { getDraft, getFormSchema, saveDraft } from '@/lib/forms/formService';
import { ensureFormAccess } from '@/lib/forms/permissionsService';
import { encryptValue, isEncryptedValue } from '@/lib/confidential/cipher';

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
});

describe('drafts of a form with a confidential field', () => {
  const controlled = {
    ...schema,
    steps: [{ ...schema.steps[0], fields: [{ ...schema.steps[0].fields[0], confidential: true }] }],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(ensureFormAccess).mockResolvedValue(null);
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 5).toString('base64');
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('saves confidential values encrypted', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(controlled);
    vi.mocked(saveDraft).mockImplementation(async (draft: any) => draft);

    const response = await POST(ctx({ id: 'u1', role: 'client' }, { current_step: 0, data: { step_1: { name: 'Ada' } } }));

    expect(response.status).toBe(200);
    const saved = vi.mocked(saveDraft).mock.calls[0][0] as any;
    expect(isEncryptedValue(saved.data.step_1.name)).toBe(true);
    expect((await response.json()).draft.data).toEqual({ step_1: { name: 'Ada' } });
  });

  it('gives the owner their draft back decrypted', async () => {
    const token = await encryptValue('Ada', 'form_1:step_1.name');
    vi.mocked(getDraft).mockResolvedValue({ id: 'd', data: { step_1: { name: token } } } as any);

    const body = await (await GET(ctx({ id: 'u1', role: 'client' }))).json();

    expect(body.draft.data).toEqual({ step_1: { name: 'Ada' } });
  });
});
