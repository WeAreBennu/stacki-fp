import { describe, it, expect, vi, beforeEach } from 'vitest';
import { saveInternalResponse } from '@/lib/submissions/internalDataResponse';
import { InternalDataConflictError, saveInternalData } from '@/lib/submissions/internalDataService';
import { emptyAnswers } from '@/lib/flows/answers';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import type { ModuleSchemas } from '@/lib/flows/types';

vi.mock('@/lib/submissions/internalDataService', async (importActual) => ({
  ...(await importActual<typeof import('@/lib/submissions/internalDataService')>()),
  saveInternalData: vi.fn(),
}));

const modules: ModuleSchemas = {};
for (const seed of BUILD_SHEET_MODULES) {
  const extra = seed.slug === BUILD_SHEET_FLOW.start
    ? [{ id: 'qp_review', title: 'QP review', internal: true, fields: [{ id: 'signed_by', type: 'text' as const, label: 'Signed by' }] }]
    : [];
  modules[seed.slug] = { slug: seed.slug, name: seed.name, revision: 1, steps: [...seed.steps, ...extra] };
}

const db = {} as any;
const submission = { id: 's1', form_data: emptyAnswers() };
const data = { start: { qp_review: { signed_by: 'QP' } } };
const request = (body: unknown) => saveInternalResponse({ db, submission, modules, body, userId: 'admin-1' });

beforeEach(() => vi.clearAllMocks());

describe('saveInternalResponse', () => {
  it('saves valid internal values with the reason and returns the new record', async () => {
    vi.mocked(saveInternalData).mockResolvedValue({ data, version: 1 });
    const response = await request({ data, expected_version: 0, edit_reason: 'Signed off' });
    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ internal: { data, version: 1 } });
    expect(saveInternalData).toHaveBeenCalledWith(db, 's1', data, { editedBy: 'admin-1', editReason: 'Signed off', expectedVersion: 0 });
  });

  it('refuses a body without a reason', async () => {
    const response = await request({ data, expected_version: 0, edit_reason: ' ' });
    expect(response.status).toBe(400);
    expect(saveInternalData).not.toHaveBeenCalled();
  });

  it('refuses values for client fields', async () => {
    const response = await request({ data: { start: { contact: { x: 1 } } }, expected_version: 0, edit_reason: 'r' });
    expect(response.status).toBe(400);
    expect((await response.json()).details).toEqual({ 'start.contact.x': 'Unknown field: contact.x' });
  });

  it('answers a stale version with 409 and the current values', async () => {
    vi.mocked(saveInternalData).mockRejectedValue(new InternalDataConflictError({ data, version: 2 }));
    const response = await request({ data, expected_version: 1, edit_reason: 'r' });
    expect(response.status).toBe(409);
    expect((await response.json()).current).toEqual({ data, version: 2 });
  });

  it('passes other errors on', async () => {
    vi.mocked(saveInternalData).mockRejectedValue(new Error('down'));
    await expect(request({ data, expected_version: 0, edit_reason: 'r' })).rejects.toThrow('down');
  });
});
