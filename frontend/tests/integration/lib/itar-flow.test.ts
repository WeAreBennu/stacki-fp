// End-to-end flow for confidential (ITAR controlled) fields: the real API
// route handlers, real encryption and the real local database.
// Requires a live local Supabase (docker-compose up -d db kong rest auth)

import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { createClient } from '@supabase/supabase-js';
import { POST as submit } from '@/pages/api/forms/[id]/submit';
import { POST as saveDraft } from '@/pages/api/forms/[id]/draft';
import { GET as getSubmission } from '@/pages/api/submissions/[id]';
import { GET as listSubmissions } from '@/pages/api/submissions/index';

const admin = createClient(process.env.PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const staff = (usPerson: boolean) => ({ id: crypto.randomUUID(), email: 's@qp.local', role: 'admin', profileComplete: true, usPerson });
const post = (user: unknown, formId: string, body: unknown) =>
  ({ locals: { user }, params: { id: formId }, request: new Request('http://x', { method: 'POST', body: JSON.stringify(body) }) }) as any;

describe('ITAR controlled submission flow', () => {
  let client: { id: string; email: string; role: 'client'; profileComplete: true; usPerson: false };
  let formId: string;
  let submissionId: string;

  beforeAll(async () => {
    process.env.CONFIDENTIAL_DATA_KEY = Buffer.alloc(32, 11).toString('base64');
    const email = `itar-flow-${Date.now()}@example.com`;
    const { data } = await admin.auth.admin.createUser({ email, password: 'TestPassword123!', email_confirm: true });
    client = { id: data.user!.id, email, role: 'client', profileComplete: true, usPerson: false };
    await admin.from('profiles').insert({ id: client.id, email, role: 'client', is_active: true, company_name: 'Acme', first_name: 'A', last_name: 'B' });

    const { data: form, error } = await admin
      .from('form_schemas')
      .insert({
        name: 'ITAR flow', slug: `itar-flow-${Date.now()}`, created_by: client.id,
        schema: { steps: [{ id: 'die', title: 'Die', fields: [
          { id: 'die_spec', type: 'text', label: 'Die spec', confidential: true },
          { id: 'notes', type: 'text', label: 'Notes' },
        ] }] },
      })
      .select('id')
      .single();
    if (error) throw new Error(error.message);
    formId = form.id;
    await admin.from('form_permissions').insert({ user_id: client.id, form_id: formId, granted_by: client.id });
  });

  afterAll(async () => {
    await admin.from('build_sheets').delete().eq('user_id', client.id);
    await admin.from('form_drafts').delete().eq('user_id', client.id);
    await admin.from('form_permissions').delete().eq('form_id', formId);
    await admin.from('form_schemas').delete().eq('id', formId);
    await admin.from('profiles').delete().eq('id', client.id);
    await admin.auth.admin.deleteUser(client.id);
    delete process.env.CONFIDENTIAL_DATA_KEY;
  });

  it('stores a draft encrypted and returns it readable to its owner', async () => {
    const response = await saveDraft(post(client, formId, { current_step: 0, data: { die: { die_spec: 'DRAFT-SECRET' } } }));
    expect((await response.json()).draft.data.die.die_spec).toBe('DRAFT-SECRET');

    const { data } = await admin.from('form_drafts').select('data').eq('form_id', formId).eq('user_id', client.id).single();
    expect(JSON.stringify(data)).not.toContain('DRAFT-SECRET');
  });

  it('stores a submission encrypted and ITAR controlled', async () => {
    const response = await submit(post(client, formId, { data: { die: { die_spec: 'SUBMIT-SECRET', notes: 'plain' } } }));
    submissionId = (await response.json()).id;

    const { data } = await admin.from('build_sheets').select('form_data, itar_controlled').eq('id', submissionId).single();
    expect(data!.itar_controlled).toBe(true);
    expect(JSON.stringify(data)).not.toContain('SUBMIT-SECRET');
    expect(data!.form_data.die.notes).toBe('plain');
  });

  it('shows it decrypted and marked to a verified US person, and logs the view', async () => {
    const viewer = staff(true);
    const body = await (await getSubmission({ locals: { user: viewer }, params: { id: submissionId } } as any)).json();

    expect(body.form_data.die.die_spec).toBe('SUBMIT-SECRET');
    expect(body.itar_marking).toContain('22 CFR 120-130');
    const { data: views } = await admin.from('audit_log').select('itar_controlled').eq('user_id', viewer.id).eq('action', 'VIEW');
    expect(views).toEqual([{ itar_controlled: true }]);
  });

  it('hides it from staff who are not verified US persons', async () => {
    const viewer = staff(false);
    expect((await getSubmission({ locals: { user: viewer }, params: { id: submissionId } } as any)).status).toBe(404);
    const list = await (await listSubmissions({ locals: { user: viewer }, url: new URL('http://x/api/submissions?limit=100') } as any)).json();
    expect(list.submissions.map((s: { id: string }) => s.id)).not.toContain(submissionId);
  });
});
