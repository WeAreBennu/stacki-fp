import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  updateFormSchema: vi.fn(),
  getFormSchema: vi.fn(),
}));

import { PUT } from '@/pages/api/forms/[id]/update';
import { updateFormSchema, getFormSchema } from '@/lib/forms/formService';

// Default row: a module the flow does not use. Other cases override it per test.
vi.mocked(getFormSchema).mockResolvedValue({ id: 'form_1', slug: 'custom-module', kind: 'module' } as any);
const formRow = { id: 'form_1', slug: 'my-form', kind: 'form' } as any;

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

  it.each(['admin', 'developer'])('returns 403 when %s edits an ordinary form row', async (role) => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(formRow);
    const response = await PUT(ctx({ id: 'a1', role }, validInput));
    expect(response.status).toBe(403);
    expect(updateFormSchema).not.toHaveBeenCalled();
  });

  it('lets an admin edit a module', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form_1', slug: 'custom-module', kind: 'module' } as any);
    vi.mocked(updateFormSchema).mockResolvedValue({ id: 'form_1' } as any);

    const response = await PUT(ctx({ id: 'a1', role: 'admin' }, validInput));
    expect(response.status).toBe(200);
    expect(updateFormSchema).toHaveBeenCalled();
  });

  it('returns 400 for the build sheet flow row, which is defined in code', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form_1', slug: 'build-sheet', kind: 'flow' } as any);

    const response = await PUT(ctx({ id: 'u1', role: 'developer' }, validInput));
    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'The build sheet flow is defined in code' });
    expect(updateFormSchema).not.toHaveBeenCalled();
  });

  it('blocks a module save that breaks a field the flow uses, listing the violations', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form_1', slug: 'bga-package', kind: 'module' } as any);

    const response = await PUT(ctx({ id: 'u1', role: 'developer' }, validInput));
    const body = await response.json();

    expect(response.status).toBe(400);
    expect(body.error).toBe(
      'Used by the build sheet flow: Package type (package.package_type), Who provides the substrates? (package.provider), Requires decapsulation? (package.decapsulation), Quantity (package.package_quantity)'
    );
    expect(body.violations).toHaveLength(4);
    expect(updateFormSchema).not.toHaveBeenCalled();
  });

  it('does not run the field guard for a module the flow does not use', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form_1', slug: 'custom-module', kind: 'module' } as any);
    vi.mocked(updateFormSchema).mockResolvedValue({ id: 'form_1' } as any);

    const response = await PUT(ctx({ id: 'u1', role: 'developer' }, validInput));
    expect(response.status).toBe(200);
  });

  it('returns 404 when the form does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(null);

    const response = await PUT(ctx({ id: 'u1', role: 'developer' }, validInput));
    expect(response.status).toBe(404);
    expect(updateFormSchema).not.toHaveBeenCalled();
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
