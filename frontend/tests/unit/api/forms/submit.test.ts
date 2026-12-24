import { describe, it, expect, vi, beforeEach } from 'vitest';

vi.mock('@/lib/forms/formService', () => ({
  getFormSchema: vi.fn(),
  submitForm: vi.fn(),
}));

vi.mock('@/lib/flows/flowWriteResponses', () => ({
  submitFlowResponse: vi.fn(),
}));

vi.mock('@/lib/db/supabase', () => ({ createServerClient: vi.fn(() => ({ server: true })) }));
vi.mock('@/lib/analytics/recordValidationEvents', () => ({
  recordValidationEvents: vi.fn(async () => undefined),
}));
vi.mock('@/lib/submissions/submissionService', () => ({ getSubmission: vi.fn() }));
vi.mock('@/lib/pdf/stored', () => ({
  createSubmissionPdfDeps: vi.fn(() => ({ deps: true })),
  storeSubmissionPdfs: vi.fn(async () => undefined),
}));

vi.mock('@/lib/notifications/createSubmissionNoticeDeps', () => ({
  createSubmissionNoticeDeps: vi.fn(() => ({ notice: true })),
}));
vi.mock('@/lib/notifications/submissionNotice', () => ({ notifySubmission: vi.fn(async () => undefined) }));

import { POST } from '@/pages/api/forms/[id]/submit';
import { recordValidationEvents } from '@/lib/analytics/recordValidationEvents';
import { submitFlowResponse } from '@/lib/flows/flowWriteResponses';
import { getFormSchema, submitForm } from '@/lib/forms/formService';
import { getSubmission } from '@/lib/submissions/submissionService';
import { createSubmissionPdfDeps, storeSubmissionPdfs } from '@/lib/pdf/stored';
import { createSubmissionNoticeDeps } from '@/lib/notifications/createSubmissionNoticeDeps';
import { notifySubmission } from '@/lib/notifications/submissionNotice';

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

function ctx(user: any, body: any, cfContext?: { waitUntil: (p: Promise<unknown>) => void }) {
  return {
    locals: { user, cfContext },
    params: { id: 'form_1' },
    url: new URL('https://portal.example.com/api/forms/form_1/submit'),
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
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    const response = await POST(ctx({ id: 'u1', role: 'developer' }, {}));
    expect(response.status).toBe(400);
  });

  it('returns 404 when the form schema does not exist', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(null);
    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }));
    expect(response.status).toBe(404);
  });

  it('returns 403 to a client submitting a form that is not the build sheet', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);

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
    expect(recordValidationEvents).toHaveBeenCalledWith({ server: true }, 'form_1', body.details);
  });

  it('submits with the server-validated (and calculation-corrected) data on success', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');

    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }));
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

    expect(submitFlowResponse).toHaveBeenCalledWith(flow, { id: 'u1', role: 'client' }, body, expect.any(Function));
    expect(await response.text()).toBe('flow');
    expect(submitForm).not.toHaveBeenCalled();

    // The flow submit gets the same PDF-on-submit step.
    await vi.mocked(submitFlowResponse).mock.calls[0][3]('flow-id');
    expect(storeSubmissionPdfs).toHaveBeenCalledWith({ deps: true }, getSubmission, 'flow-id');
    expect(notifySubmission).toHaveBeenCalledWith({ notice: true }, 'flow-id');
  });

  it('stores both PDFs of the new submission inline when there is no Workers context', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');

    await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }));

    expect(createSubmissionPdfDeps).toHaveBeenCalledWith({ server: true });
    expect(storeSubmissionPdfs).toHaveBeenCalledWith({ deps: true }, getSubmission, 'new-id');
  });

  it('emails the QP team about the new submission', async () => {
    vi.stubEnv('PUBLIC_SITE_URL', '');
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');

    await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }));

    expect(createSubmissionNoticeDeps).toHaveBeenCalledWith({ server: true }, 'https://portal.example.com');
    expect(notifySubmission).toHaveBeenCalledWith({ notice: true }, 'new-id');
    vi.unstubAllEnvs();
  });

  it('sends no email when the submission is refused', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: {} } }));
    expect(notifySubmission).not.toHaveBeenCalled();
  });

  it('still answers 200 and stores the PDFs when the email step fails', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');
    vi.mocked(notifySubmission).mockRejectedValueOnce(new Error('mail'));

    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }));

    expect(response.status).toBe(200);
    expect(storeSubmissionPdfs).toHaveBeenCalled();
  });

  it('hands the PDF work to waitUntil on Workers', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');
    const cfContext = { waitUntil: vi.fn() };

    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }, cfContext));

    expect(response.status).toBe(200);
    expect(cfContext.waitUntil).toHaveBeenCalledWith(expect.any(Promise));
  });

  it('still answers 200 when the PDF step fails', async () => {
    vi.mocked(getFormSchema).mockResolvedValue(schema);
    vi.mocked(submitForm).mockResolvedValue('new-id');
    vi.mocked(storeSubmissionPdfs).mockRejectedValueOnce(new Error('render'));

    const response = await POST(ctx({ id: 'u1', role: 'developer' }, { data: { step_1: { name: 'Ada' } } }));

    expect(response.status).toBe(200);
    expect((await response.json()).id).toBe('new-id');
  });

  it('records validation events when a flow submit fails with details', async () => {
    const flow = { ...schema, kind: 'flow', slug: 'build-sheet' };
    vi.mocked(getFormSchema).mockResolvedValue(flow);
    vi.mocked(submitFlowResponse).mockResolvedValue(
      new Response(JSON.stringify({ error: 'Validation failed', details: { start: { qty: 'Required' } } }), {
        status: 400,
        headers: { 'Content-Type': 'application/json' },
      }),
    );

    const response = await POST(ctx({ id: 'u1', role: 'client' }, { data: {}, pins: {} }));

    expect(response.status).toBe(400);
    expect(recordValidationEvents).toHaveBeenCalledWith({ server: true }, 'build-sheet', { start: { qty: 'Required' } });
  });

  it('skips validation logging when a flow 400 response has no details', async () => {
    const flow = { ...schema, kind: 'flow', slug: 'build-sheet' };
    vi.mocked(getFormSchema).mockResolvedValue(flow);
    vi.mocked(submitFlowResponse).mockResolvedValue(new Response('bad json', { status: 400 }));

    const response = await POST(ctx({ id: 'u1', role: 'client' }, { data: {}, pins: {} }));

    expect(response.status).toBe(400);
    expect(recordValidationEvents).not.toHaveBeenCalled();
  });
});
