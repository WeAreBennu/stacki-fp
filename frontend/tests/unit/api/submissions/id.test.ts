import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));
vi.mock('@/lib/confidential/marking', () => ({ getItarMarking: vi.fn(async () => 'MARKING') }));
vi.mock('@/lib/forms/formService', () => ({ getFormSchema: vi.fn() }));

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
import { createAuditLogEntry } from '@/lib/audit/auditService';
import { getFormSchema } from '@/lib/forms/formService';
import { encryptValue, decryptValue, isEncryptedValue } from '@/lib/confidential/cipher';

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

describe('ITAR controlled submissions', () => {
  const unverified = { id: 'staff-1', email: 'a@b.com', role: 'admin', usPerson: false };
  const verified = { ...unverified, usPerson: true };
  let stored: any;

  beforeEach(async () => {
    vi.clearAllMocks();
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 2).toString('base64');
    stored = {
      id: SUBMISSION_ID, user_id: 'client-1', form_schema_id: 'f1', version: 1, itar_controlled: true,
      form_data: { die: { thickness: await encryptValue(150, 'f1:die.thickness'), notes: 'n' } },
    };
    vi.mocked(getSubmission).mockResolvedValue(stored);
  });
  afterEach(() => {
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('does not exist for staff who are not verified US persons', async () => {
    expect((await GET(ctx(unverified))).status).toBe(404);
    expect((await PATCH(ctx(unverified, validPatchBody))).status).toBe(404);
    expect(updateSubmission).not.toHaveBeenCalled();
  });

  it('is decrypted, marked and logged for a verified US person', async () => {
    const response = await GET(ctx(verified));
    const body = await response.json();

    expect(response.status).toBe(200);
    expect(body.form_data.die).toEqual({ thickness: 150, notes: 'n' });
    expect(body.confidential_fields).toEqual(['die.thickness']);
    expect(body.itar_marking).toBe('MARKING');
    expect(createAuditLogEntry).toHaveBeenCalledWith(expect.objectContaining({ action: 'VIEW', resource_id: SUBMISSION_ID }));
  });

  it('re-encrypts confidential values when staff edit the form data', async () => {
    vi.mocked(getFormSchema).mockResolvedValue({
      id: 'f1',
      steps: [{ id: 'die', title: 'Die', fields: [{ id: 'thickness', type: 'number', label: 'T', confidential: true }] }],
    } as any);
    vi.mocked(updateSubmission).mockImplementation(async (_id, input: any) => ({ ...stored, ...input }));

    const response = await PATCH(ctx(verified, { ...validPatchBody, form_data: { die: { thickness: 175 } } }));

    const saved = vi.mocked(updateSubmission).mock.calls[0][1] as any;
    expect(isEncryptedValue(saved.form_data.die.thickness)).toBe(true);
    expect(await decryptValue(saved.form_data.die.thickness, 'f1:die.thickness')).toBe(175);
    expect((await response.json()).form_data.die.thickness).toBe(175);
  });

  it('keeps form data as sent for a legacy submission without a form schema', async () => {
    vi.mocked(getSubmission).mockResolvedValue({ ...stored, itar_controlled: false, form_schema_id: null });
    vi.mocked(updateSubmission).mockResolvedValue(stored);

    await PATCH(ctx(unverified, { ...validPatchBody, form_data: { a: { b: 1 } } }));

    expect(vi.mocked(updateSubmission).mock.calls[0][1]).toMatchObject({ form_data: { a: { b: 1 } } });
  });

  it('returns 404 when the submission is gone', async () => {
    vi.mocked(getSubmission).mockResolvedValue(null);
    expect((await GET(ctx(verified))).status).toBe(404);
    expect((await PATCH(ctx(verified, validPatchBody))).status).toBe(404);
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
