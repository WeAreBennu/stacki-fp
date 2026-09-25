import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
  submitForm: vi.fn(),
}));

vi.mock('@/lib/forms/permissionsService', () => ({
  ensureFormAccess: vi.fn(),
}));

import { POST } from '@/pages/api/forms/[id]/submit';
import { getFormSchema, submitForm } from '@/lib/forms/formService';
import { ensureFormAccess } from '@/lib/forms/permissionsService';
import { decryptValue, isEncryptedValue } from '@/lib/confidential/cipher';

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
      itar_controlled: false,
    });
  });

  describe('with a confidential field', () => {
    const controlled = {
      ...schema,
      steps: [{ ...schema.steps[0], fields: [{ ...schema.steps[0].fields[0], confidential: true }] }],
    };

    afterEach(() => {
      delete process.env.CONFIDENTIAL_DATA_KEY;
    });

    it('stores the value encrypted and marks the submission ITAR controlled', async () => {
      process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 9).toString('base64');
      vi.mocked(getFormSchema).mockResolvedValue(controlled);
      vi.mocked(submitForm).mockResolvedValue('new-id');

      const response = await POST(ctx({ id: 'u1', role: 'client' }, { data: { step_1: { name: 'Ada' } } }));

      expect(response.status).toBe(200);
      const saved = vi.mocked(submitForm).mock.calls[0][0];
      expect(saved.itar_controlled).toBe(true);
      expect(isEncryptedValue(saved.data.step_1.name)).toBe(true);
      expect(await decryptValue(saved.data.step_1.name, 'form_1:step_1.name')).toBe('Ada');
    });

    it('refuses to store anything when encryption is not configured', async () => {
      vi.mocked(getFormSchema).mockResolvedValue(controlled);

      const response = await POST(ctx({ id: 'u1', role: 'client' }, { data: { step_1: { name: 'Ada' } } }));

      expect(response.status).toBe(500);
      expect(submitForm).not.toHaveBeenCalled();
    });
  });
});
