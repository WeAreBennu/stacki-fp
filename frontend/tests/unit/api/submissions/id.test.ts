import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/forms/formService', () => ({ getFormSchema: vi.fn() }));
vi.mock('@/lib/flows/flowService', () => ({ loadPinnedModules: vi.fn() }));
vi.mock('@/lib/submissions/internalDataService', () => ({
  getInternalData: vi.fn(async () => ({ data: {}, version: 0 })),
}));
vi.mock('@/lib/submissions/draftSubmissions', () => ({
  getDraftSubmission: vi.fn(async () => null),
}));

vi.mock('@/lib/submissions/submissionService', async importActual => ({
  ...(await importActual<typeof import('@/lib/submissions/submissionService')>()),
  getSubmission: vi.fn(),
  updateSubmission: vi.fn(),
}));

import { GET, PATCH } from '@/pages/api/submissions/[id]';
import {
  getSubmission,
  updateSubmission,
  SubmissionConflictError,
} from '@/lib/submissions/submissionService';
import { getFormSchema } from '@/lib/forms/formService';
import { loadPinnedModules } from '@/lib/flows/flowService';
import { getDraftSubmission } from '@/lib/submissions/draftSubmissions';
import { emptyAnswers } from '@/lib/flows/answers';
import { testModules } from '../../lib/flows/fixtures';

const SUBMISSION_ID = '123e4567-e89b-12d3-a456-426614174000';

function ctx(user: any, body?: any) {
  return {
    locals: { user },
    params: { id: SUBMISSION_ID },
    request: { json: async () => body },
  } as any;
}

describe('GET /api/submissions/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await GET(ctx(null))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect((await GET(ctx({ id: '1', email: 'a@b.com', role: 'client' }))).status).toBe(403);
  });

  it('returns the submission for an admin', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);
    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    expect(response.status).toBe(200);
  });

  it('falls back to a live draft when no build_sheets row exists for the id', async () => {
    vi.mocked(getSubmission).mockResolvedValue(null);
    vi.mocked(getDraftSubmission).mockResolvedValue({
      id: SUBMISSION_ID,
      status: 'draft',
      is_live_draft: true,
      form_schema_id: null,
      form_data: emptyAnswers(),
      module_revisions: { 'shared-start': 1 },
    } as any);
    vi.mocked(loadPinnedModules).mockResolvedValue(testModules());

    const response = await GET(ctx({ id: '1', email: 'a@b.com', role: 'admin' }));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.is_live_draft).toBe(true);
    expect(body.flow_sections[0].path).toBe('start');
    expect(body.internal).toBeUndefined();
  });
});

const validPatchBody = { status: 'approved', edit_reason: 'Reviewed', expected_version: 1 };

describe('PATCH /api/submissions/[id]', () => {
  it('returns 401 when unauthenticated', async () => {
    expect((await PATCH(ctx(null, validPatchBody))).status).toBe(401);
  });

  it('returns 403 for a client role', async () => {
    expect(
      (await PATCH(ctx({ id: '1', email: 'a@b.com', role: 'client' }, validPatchBody))).status
    ).toBe(403);
  });

  it('returns 400 when edit_reason or expected_version is missing', async () => {
    const response = await PATCH(
      ctx({ id: '1', email: 'a@b.com', role: 'developer' }, { status: 'approved' })
    );
    expect(response.status).toBe(400);
    expect(updateSubmission).not.toHaveBeenCalled();
  });

  it('moves a submission to under review without an edit reason (QA-MAP:reason-not-required)', async () => {
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);
    const response = await PATCH(
      ctx({ id: 'admin-1', email: 'a@b.com', role: 'admin' }, { status: 'under_review', expected_version: 3 })
    );

    expect(response.status).toBe(200);
    expect(updateSubmission).toHaveBeenCalledWith(
      SUBMISSION_ID,
      { status: 'under_review' },
      { editedBy: 'admin-1', editReason: undefined, expectedVersion: 3 }
    );
  });

  it('updates the submission for a developer, passing editor/reason/version through', async () => {
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);
    const response = await PATCH(
      ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }, validPatchBody)
    );

    expect(response.status).toBe(200);
    expect(updateSubmission).toHaveBeenCalledWith(
      SUBMISSION_ID,
      { status: 'approved' },
      { editedBy: 'dev-1', editReason: 'Reviewed', expectedVersion: 1 }
    );
  });

  it('returns 409 with the current submission when there is a version conflict', async () => {
    const current = { id: SUBMISSION_ID, version: 2 };
    vi.mocked(updateSubmission).mockRejectedValue(new SubmissionConflictError(current as any));

    const response = await PATCH(
      ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }, validPatchBody)
    );
    const body = await response.json();

    expect(response.status).toBe(409);
    expect(body.current).toMatchObject(current);
  });

  it('returns 404 when the submission does not exist', async () => {
    vi.mocked(updateSubmission).mockRejectedValue(new Error('Submission not found'));

    const response = await PATCH(
      ctx({ id: 'dev-1', email: 'a@b.com', role: 'developer' }, validPatchBody)
    );

    expect(response.status).toBe(404);
  });
});

describe('toggle labels on the submission detail', () => {
  const admin = { id: 'a1', email: 'a@b.com', role: 'admin' };
  const schema = {
    id: 'f1',
    steps: [
      {
        id: 'die',
        title: 'Die',
        fields: [
          { id: 'note', type: 'text', label: 'Note' },
          {
            id: 'rows',
            type: 'group',
            label: 'Rows',
            children: [{ id: 'lot', type: 'text', label: 'Lot' }],
            rowToggles: [{ id: 'same', label: 'Same lot for all', childId: 'lot', mode: 'shared' }],
          },
        ],
      },
    ],
  };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_schema_id: 'f1', form_data: {} } as any);
  });

  it('supplies the labels of each group toggle from the form schema, keyed by group', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema as any);
    const body = await (await GET(ctx(admin))).json();
    expect(getFormSchema).toHaveBeenCalledWith('f1');
    expect(body.toggle_labels).toEqual({ 'die.rows': { same: 'Same lot for all' } });
  });

  it('supplies them after an edit and with a conflict', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema as any);
    vi.mocked(updateSubmission).mockResolvedValueOnce({ id: SUBMISSION_ID, form_schema_id: 'f1' } as any);
    const edited = await (await PATCH(ctx(admin, validPatchBody))).json();
    expect(edited.toggle_labels).toEqual({ 'die.rows': { same: 'Same lot for all' } });

    vi.mocked(updateSubmission).mockRejectedValueOnce(new SubmissionConflictError({ id: SUBMISSION_ID, form_schema_id: 'f1' } as any));
    const conflict = await (await PATCH(ctx(admin, validPatchBody))).json();
    expect(conflict.current.toggle_labels).toEqual({ 'die.rows': { same: 'Same lot for all' } });
  });

  it('supplies none when there is no schema or it cannot be loaded', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(null);
    expect((await (await GET(ctx(admin))).json()).toggle_labels).toEqual({});

    vi.mocked(getFormSchema).mockRejectedValue(new Error('db down'));
    const response = await GET(ctx(admin));
    expect(response.status).toBe(200);
    expect((await response.json()).toggle_labels).toEqual({});

    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_schema_id: null, form_data: {} } as any);
    expect((await (await GET(ctx(admin))).json()).toggle_labels).toEqual({});
  });
});

describe('PATCH /api/submissions/[id] form_data validation (#251)', () => {
  const dev = { id: 'dev-1', email: 'a@b.com', role: 'developer' };
  const schema = {
    id: 'f1',
    steps: [
      { id: 'die', title: 'Die', fields: [{ id: 'note', type: 'text', label: 'Note', validation: { required: true } }] },
    ],
  };
  const body = { form_data: { die: { note: '' } }, edit_reason: 'Fixing note', expected_version: 2 };

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('rejects invalid form_data without saving, when the submission has a schema', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_schema_id: 'f1' } as any);
    vi.mocked(getFormSchema).mockResolvedValue(schema as any);

    const response = await PATCH(ctx(dev, body));

    expect(response.status).toBe(400);
    expect(updateSubmission).not.toHaveBeenCalled();
  });

  it('saves valid form_data', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_schema_id: 'f1' } as any);
    vi.mocked(getFormSchema).mockResolvedValue(schema as any);
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);

    const valid = { ...body, form_data: { die: { note: 'Fixed' } } };
    const response = await PATCH(ctx(dev, valid));

    expect(response.status).toBe(200);
    expect(updateSubmission).toHaveBeenCalled();
  });

  it('skips validation when the submission has no form schema to check against', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_schema_id: null } as any);
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);

    const response = await PATCH(ctx(dev, body));

    expect(response.status).toBe(200);
    expect(updateSubmission).toHaveBeenCalled();
  });

  it('stores the checked form_data, with calculated values recomputed', async () => {
    const area = { id: 'area', type: 'number', label: 'Area', calculate: { formula: 'die.width * die.height', dependencies: ['die.width', 'die.height'] } };
    const size = (id: string) => ({ id, type: 'number', label: id });
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_schema_id: 'f1' } as any);
    vi.mocked(getFormSchema).mockResolvedValue({ id: 'f1', steps: [{ id: 'die', title: 'Die', fields: [size('width'), size('height'), area] }] } as any);
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);

    await PATCH(ctx(dev, { ...body, form_data: { die: { width: 2, height: 3, area: 99 } } }));

    expect(updateSubmission).toHaveBeenCalledWith(
      SUBMISSION_ID,
      { form_data: { die: { width: 2, height: 3, area: 6 } } },
      expect.anything(),
    );
  });

  it('answers 404 when the submission no longer exists', async () => {
    vi.mocked(getSubmission).mockResolvedValue(null);

    const response = await PATCH(ctx(dev, body));

    expect(response.status).toBe(404);
    expect(updateSubmission).not.toHaveBeenCalled();
  });

  it('skips validation when the schema cannot be loaded', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_schema_id: 'f1' } as any);
    vi.mocked(getFormSchema).mockResolvedValue(null);
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);

    const response = await PATCH(ctx(dev, body));

    expect(response.status).toBe(200);
  });

  it('does not validate form_data when the edit does not touch it', async () => {
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);

    const response = await PATCH(ctx(dev, validPatchBody));

    expect(response.status).toBe(200);
    expect(getSubmission).not.toHaveBeenCalled();
  });
});

describe('PATCH /api/submissions/[id] flow form_data validation (#251)', () => {
  const dev = { id: 'dev-1', email: 'a@b.com', role: 'developer' };
  const pins = { 'shared-start': 1 };

  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(loadPinnedModules).mockResolvedValue(testModules());
  });

  it('rejects an edit that fails flow validation, without saving', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, module_revisions: pins } as any);

    const response = await PATCH(ctx(dev, { form_data: emptyAnswers(), edit_reason: 'x', expected_version: 1 }));

    expect(response.status).toBe(400);
    expect(updateSubmission).not.toHaveBeenCalled();
  });

  const answered = {
    ...emptyAnswers(),
    start: { main: { note: 'hi' } },
    services: { waferPrep: true },
    furnished: { main: { note: 'hi' } },
    waferPrep: { main: { note: 'hi' } },
    ending: { main: { note: 'hi' } },
  };
  const edit = (form_data: unknown) => PATCH(ctx(dev, { form_data, edit_reason: 'x', expected_version: 1 }));

  it('saves the checked answers with their current rule warnings', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, module_revisions: pins } as any);
    vi.mocked(updateSubmission).mockResolvedValue({ id: SUBMISSION_ID } as any);

    // Wafer prep answers left over after the service was dropped are not stored.
    const response = await edit({
      ...answered,
      services: { waferPrep: false },
      builds: [{ id: 'b_0000000001', type: 'standard', name: 'Build 1', dieArrival: 'tape', modules: {} }],
    });

    expect(response.status).toBe(200);
    const [, saved] = vi.mocked(updateSubmission).mock.calls[0];
    expect(saved.form_data).toMatchObject({ start: { main: { note: 'hi' } }, waferPrep: null });
    expect(saved.rule_warnings).toEqual([]);
  });

  it('refuses a QP-only value, so it never reaches answers the client sees', async () => {
    const modules = testModules();
    modules['shared-start'].steps[0].fields.push({ id: 'qp_processing', type: 'text', label: 'QP processing', internal: true });
    vi.mocked(loadPinnedModules).mockResolvedValue(modules);
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, module_revisions: pins } as any);

    const response = await edit({ ...answered, start: { main: { note: 'hi', qp_processing: 'secret' } } });

    expect(response.status).toBe(400);
    expect((await response.json()).details.start).toEqual({ 'main.qp_processing': expect.stringContaining('Unknown field') });
    expect(updateSubmission).not.toHaveBeenCalled();
  });
});

describe('GET /api/submissions/[id] flow sections', () => {
  const admin = { id: '1', email: 'a@b.com', role: 'admin' };
  const pins = { 'shared-start': 1 };
  const flowSubmission = { id: SUBMISSION_ID, form_schema_id: null, form_data: emptyAnswers(), module_revisions: pins };

  beforeEach(() => vi.clearAllMocks());

  it('adds flow_sections built from the pinned module revisions', async () => {
    vi.mocked(getSubmission).mockResolvedValue(flowSubmission as any);
    vi.mocked(loadPinnedModules).mockResolvedValue(testModules());
    const body = await (await GET(ctx(admin))).json();
    expect(loadPinnedModules).toHaveBeenCalledWith(pins);
    expect(body.flow_sections[0].path).toBe('start');
    expect(body.internal).toEqual({ data: {}, version: 0, sections: [] });
  });

  it('adds the modules the form-data editor works from, without QP-only fields (#251)', async () => {
    const modules = testModules();
    modules['shared-start'].steps[0].fields.push({ id: 'qp_processing', type: 'text', label: 'QP processing', internal: true });
    vi.mocked(getSubmission).mockResolvedValue(flowSubmission as any);
    vi.mocked(loadPinnedModules).mockResolvedValue(modules);
    const body = await (await GET(ctx(admin))).json();
    expect(body.flow_edit_modules['shared-start'].steps[0].fields.map((f: any) => f.id)).toEqual(['note']);
  });

  it('leaves flow_sections out when the pinned modules cannot be loaded', async () => {
    vi.mocked(getSubmission).mockResolvedValue(flowSubmission as any);
    vi.mocked(loadPinnedModules).mockRejectedValue(new Error('gone'));
    const response = await GET(ctx(admin));
    expect(response.status).toBe(200);
    expect((await response.json()).flow_sections).toBeUndefined();
  });

  it('does not load modules for a submission without pins', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ id: SUBMISSION_ID, form_data: {}, module_revisions: null } as any);
    await GET(ctx(admin));
    expect(loadPinnedModules).not.toHaveBeenCalled();
  });
});
