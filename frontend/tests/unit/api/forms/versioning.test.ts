// API tests for form schema history: versions list, rollback, delete, and
// the update route passing the actor and reason to the service.

import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  updateFormSchema: vi.fn(),
  deleteFormSchema: vi.fn(),
  getFormSchema: vi.fn(),
}));

vi.mock('@/lib/forms/formSchemaVersions', () => ({
  listFormSchemaVersions: vi.fn(),
  getFormSchemaVersion: vi.fn(),
}));

vi.mock('@/lib/forms/rollbackFormSchema', () => ({
  rollbackFormSchema: vi.fn(),
}));

import { PUT } from '@/pages/api/forms/[id]/update';
import { DELETE } from '@/pages/api/forms/[id]';
import { GET as GET_VERSIONS } from '@/pages/api/forms/[id]/versions';
import { POST as POST_ROLLBACK } from '@/pages/api/forms/[id]/rollback';
import { updateFormSchema, deleteFormSchema, getFormSchema } from '@/lib/forms/formService';
import { listFormSchemaVersions, getFormSchemaVersion } from '@/lib/forms/formSchemaVersions';
import { rollbackFormSchema } from '@/lib/forms/rollbackFormSchema';
import { FormNotFoundError, FormVersionNotFoundError } from '@/lib/forms/formErrors';

const developer = { id: 'dev-1', email: 'dev@example.com', role: 'developer' };
const admin = { id: 'adm-1', email: 'adm@example.com', role: 'admin' };

// Default row: a module the flow does not use. Other cases override it per test.
vi.mocked(getFormSchema).mockResolvedValue({ id: 'form-1', slug: 'custom-module', kind: 'module' } as any);
const formRow = { id: 'form-1', slug: 'my-form', kind: 'form' } as any;

function ctx(user: any, body?: any, params: Record<string, string> = { id: 'form-1' }) {
  return {
    locals: { user },
    params,
    request: { json: async () => body },
  } as any;
}

const validInput = {
  name: 'Form',
  version: 2,
  steps: [{ id: 'step_1', title: 'Step 1', fields: [] }],
};

describe('PUT /api/forms/[id] records who changed it and why', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('passes the signed-in developer and the edit reason to updateFormSchema', async () => {
    vi.mocked(updateFormSchema).mockResolvedValue({ id: 'form-1' } as any);

    const response = await PUT(ctx(developer, { ...validInput, edit_reason: 'Fix labels' }));

    expect(response.status).toBe(200);
    expect(updateFormSchema).toHaveBeenCalledWith(
      'form-1',
      expect.objectContaining({ name: 'Form' }),
      { editedBy: 'dev-1', editReason: 'Fix labels' }
    );
  });

  it('returns 404 when the form does not exist', async () => {
    vi.mocked(updateFormSchema).mockRejectedValue(new FormNotFoundError());

    const response = await PUT(ctx(developer, validInput));

    expect(response.status).toBe(404);
  });

  it('returns 403 for an admin on a row that is not a module', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(formRow);
    const response = await PUT(ctx(admin, validInput));

    expect(response.status).toBe(403);
    expect(updateFormSchema).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/forms/[id]', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('soft-deletes the form for a developer and returns 204', async () => {
    vi.mocked(deleteFormSchema).mockResolvedValue(undefined);

    const response = await DELETE(ctx(developer));

    expect(response.status).toBe(204);
    expect(deleteFormSchema).toHaveBeenCalledWith('form-1', { editedBy: 'dev-1' });
  });

  it('returns 401 when unauthenticated and 403 for a non-developer', async () => {
    expect((await DELETE(ctx(null))).status).toBe(401);
    expect((await DELETE(ctx(admin))).status).toBe(403);
    expect(deleteFormSchema).not.toHaveBeenCalled();
  });

  it('returns 400 when no id is given', async () => {
    const response = await DELETE(ctx(developer, undefined, {}));

    expect(response.status).toBe(400);
  });

  it('returns 404 when the form does not exist', async () => {
    vi.mocked(deleteFormSchema).mockRejectedValue(new FormNotFoundError());

    expect((await DELETE(ctx(developer))).status).toBe(404);
  });

  it('returns a generic 500 for unexpected errors', async () => {
    vi.mocked(deleteFormSchema).mockRejectedValue(new Error('db down'));

    const response = await DELETE(ctx(developer));
    const body = await response.json();

    expect(response.status).toBe(500);
    expect(JSON.stringify(body)).not.toContain('db down');
  });
});

describe('GET /api/forms/[id]/versions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('lists the revisions for a developer', async () => {
    vi.mocked(listFormSchemaVersions).mockResolvedValue([{ revision: 2 }, { revision: 1 }] as any);

    const response = await GET_VERSIONS(ctx(developer));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(listFormSchemaVersions).toHaveBeenCalledWith('form-1');
    expect(body).toEqual({ versions: [{ revision: 2 }, { revision: 1 }] });
  });

  it('denies an admin on a row that is not a module', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(formRow);
    expect((await GET_VERSIONS(ctx(admin))).status).toBe(403);
    expect((await GET_VERSIONS(ctx(null))).status).toBe(401);
    expect(listFormSchemaVersions).not.toHaveBeenCalled();
  });

  it('returns 400 when no id is given', async () => {
    expect((await GET_VERSIONS(ctx(developer, undefined, {}))).status).toBe(400);
  });

  it('returns a generic 500 when the lookup fails', async () => {
    vi.mocked(listFormSchemaVersions).mockRejectedValue(new Error('db down'));

    expect((await GET_VERSIONS(ctx(developer))).status).toBe(500);
  });
});

describe('POST /api/forms/[id]/rollback', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('restores the revision for a developer and returns the updated form', async () => {
    vi.mocked(rollbackFormSchema).mockResolvedValue({ id: 'form-1', version: 1 } as any);

    const response = await POST_ROLLBACK(ctx(developer, { revision: 1, edit_reason: 'Undo' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(rollbackFormSchema).toHaveBeenCalledWith('form-1', 1, {
      editedBy: 'dev-1',
      editReason: 'Undo',
    });
    expect(body).toEqual({ id: 'form-1', version: 1 });
  });

  it('works without a reason', async () => {
    vi.mocked(rollbackFormSchema).mockResolvedValue({ id: 'form-1' } as any);

    await POST_ROLLBACK(ctx(developer, { revision: 3 }));

    expect(rollbackFormSchema).toHaveBeenCalledWith('form-1', 3, {
      editedBy: 'dev-1',
      editReason: undefined,
    });
  });

  it('denies an admin on a row that is not a module', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(formRow);
    expect((await POST_ROLLBACK(ctx(admin, { revision: 1 }))).status).toBe(403);
    expect(rollbackFormSchema).not.toHaveBeenCalled();
  });

  it('returns 400 for an invalid revision', async () => {
    const response = await POST_ROLLBACK(ctx(developer, { revision: 0 }));

    expect(response.status).toBe(400);
    expect(rollbackFormSchema).not.toHaveBeenCalled();
  });

  it('returns 400 when no id is given', async () => {
    expect((await POST_ROLLBACK(ctx(developer, { revision: 1 }, {}))).status).toBe(400);
  });

  it('returns 404 when the form or the revision does not exist', async () => {
    vi.mocked(rollbackFormSchema).mockRejectedValueOnce(new FormNotFoundError());
    expect((await POST_ROLLBACK(ctx(developer, { revision: 1 }))).status).toBe(404);

    vi.mocked(rollbackFormSchema).mockRejectedValueOnce(new FormVersionNotFoundError());
    expect((await POST_ROLLBACK(ctx(developer, { revision: 9 }))).status).toBe(404);
  });

  it('returns a generic 500 for unexpected errors', async () => {
    vi.mocked(rollbackFormSchema).mockRejectedValue(new Error('db down'));

    expect((await POST_ROLLBACK(ctx(developer, { revision: 1 }))).status).toBe(500);
  });

  it('lets an admin roll back a module, but not a form row', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'custom-module', kind: 'module' } as any);
    vi.mocked(rollbackFormSchema).mockResolvedValue({ id: 'form-1' } as any);
    expect((await POST_ROLLBACK(ctx(admin, { revision: 1 }))).status).toBe(200);

    vi.mocked(getFormSchema).mockResolvedValueOnce(formRow);
    expect((await POST_ROLLBACK(ctx(admin, { revision: 1 }))).status).toBe(403);
  });

  it('refuses to roll back the build sheet flow row, which is defined in code', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'build-sheet', kind: 'flow' } as any);

    const response = await POST_ROLLBACK(ctx(developer, { revision: 1 }));

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: 'The build sheet flow is defined in code' });
    expect(getFormSchemaVersion).not.toHaveBeenCalled();
    expect(rollbackFormSchema).not.toHaveBeenCalled();
  });

  it('blocks a module rollback whose target breaks a field the flow uses', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'bga-package', kind: 'module' } as any);
    vi.mocked(getFormSchemaVersion).mockResolvedValueOnce({
      revision: 1,
      steps: [{ id: 'package', title: 'Package', fields: [] }],
    } as any);

    const response = await POST_ROLLBACK(ctx(admin, { revision: 1 }));
    const body = await response.json();

    expect(getFormSchemaVersion).toHaveBeenCalledWith('form-1', 1);
    expect(response.status).toBe(400);
    expect(body.violations).toHaveLength(3);
    expect(rollbackFormSchema).not.toHaveBeenCalled();
  });

  it('leaves a missing revision to rollbackFormSchema, which reports it as 404', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'bga-package', kind: 'module' } as any);
    vi.mocked(getFormSchemaVersion).mockResolvedValueOnce(null);
    vi.mocked(rollbackFormSchema).mockRejectedValueOnce(new FormVersionNotFoundError());

    // A missing target is left to rollbackFormSchema, which reports it as 404.
    expect((await POST_ROLLBACK(ctx(admin, { revision: 9 }))).status).toBe(404);
    expect(rollbackFormSchema).toHaveBeenCalledWith('form-1', 9, expect.anything());
  });

  it('returns 404 when the form does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(null);
    expect((await POST_ROLLBACK(ctx(developer, { revision: 1 }))).status).toBe(404);
    expect(rollbackFormSchema).not.toHaveBeenCalled();
  });
});

describe('DELETE /api/forms/[id] protects the build sheet flow', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form-1', slug: 'my-form', kind: 'form' } as any);
  });

  it('refuses to delete the flow row', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'build-sheet', kind: 'flow' } as any);

    const response = await DELETE(ctx(developer));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'The build sheet flow cannot be deleted' });
    expect(deleteFormSchema).not.toHaveBeenCalled();
  });

  it('refuses to delete a module the flow uses', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'bga-package', kind: 'module' } as any);

    const response = await DELETE(ctx(developer));
    expect(response.status).toBe(409);
    expect(await response.json()).toEqual({ error: 'This module is used by the build sheet flow' });
    expect(deleteFormSchema).not.toHaveBeenCalled();
  });

  it('deletes a module the flow does not use', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'custom-module', kind: 'module' } as any);
    vi.mocked(deleteFormSchema).mockResolvedValue(undefined);

    expect((await DELETE(ctx(developer))).status).toBe(204);
  });

  it('keeps the 404 path when the form does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce(null);
    vi.mocked(deleteFormSchema).mockRejectedValueOnce(new FormNotFoundError());

    expect((await DELETE(ctx(developer))).status).toBe(404);
  });
});

describe('GET /api/forms/[id]/versions for modules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'form-1', slug: 'my-form', kind: 'form' } as any);
  });

  it('lets an admin read the history of a module', async () => {
    vi.mocked(getFormSchema).mockResolvedValueOnce({ id: 'form-1', slug: 'custom-module', kind: 'module' } as any);
    vi.mocked(listFormSchemaVersions).mockResolvedValue([{ revision: 1 }] as any);

    expect((await GET_VERSIONS(ctx(admin))).status).toBe(200);
  });

  it('denies an admin the history of a form row', async () => {
    expect((await GET_VERSIONS(ctx(admin))).status).toBe(403);
    expect(listFormSchemaVersions).not.toHaveBeenCalled();
  });
});
