// Checklist section 6: Client isolation

import { tokenFor, userIdFor } from './support/auth';
import { removeForms, removeUploads } from './support/cleanup';
import { createDraft, createForm, createSubmission, grant, submission } from './support/data';
import { rest } from './support/db';
import { ANON_KEY, RUN_ID, SUPABASE_URL } from './support/env';
import { expect, test } from './support/fixtures';
import { openForm } from './support/fill';
import { formAData, FORM_A_STEPS } from './support/schemas';
import type { AccountKey } from './support/accounts';

const NAME = `${RUN_ID} isolation`;
const ids = { form: '', sub: '' };
let filePath = '';

// Direct Supabase call with a client's own JWT and the public anon key.
function asClient(key: AccountKey, path: string, init: RequestInit = {}) {
  return fetch(`${SUPABASE_URL}/${path}`, {
    ...init,
    headers: { apikey: ANON_KEY, Authorization: `Bearer ${tokenFor(key)}`, ...(init.headers ?? {}) },
  });
}

test.beforeAll(async () => {
  ids.form = await createForm(NAME, FORM_A_STEPS);
  await grant(ids.form, 'client1@acme.example.com');
  await grant(ids.form, 'client2@globex.example.com');
  ids.sub = await createSubmission(ids.form, 'client1@acme.example.com', formAData(`${RUN_ID} secret`));
  await createDraft(ids.form, 'client1@acme.example.com', { details: { customer_name: `${RUN_ID} draft secret` } });
  // Uploaded with client1's own token, so storage RLS applies as in the app.
  filePath = `${userIdFor('client1')}/${ids.form}/drawing/${RUN_ID}.pdf`;
  const res = await asClient('client1', `storage/v1/object/build-sheets/${filePath}`, {
    method: 'POST', headers: { 'Content-Type': 'application/pdf' }, body: '%PDF-1.4 e2e',
  });
  expect(res.ok).toBe(true);
});
test.afterAll(async () => {
  await removeUploads([filePath]);
  await removeForms([ids.form]);
});

test.describe('6. Client isolation', () => {
  test("client2 cannot see client1's submission or draft by any page or `/api/*` call", async ({ as, api }) => {
    expect((await api('client2', 'GET', '/api/submissions')).status()).toBe(403);
    expect((await api('client2', 'GET', `/api/submissions/${ids.sub}`)).status()).toBe(403);
    expect((await api('client2', 'GET', `/api/submissions/${ids.sub}/versions`)).status()).toBe(403);
    const draft = await api('client2', 'GET', `/api/forms/${ids.form}/draft`);
    expect(draft.status()).toBe(200);
    expect((await draft.json()).draft).toBeNull();

    const rows = await asClient('client2', `rest/v1/build_sheets?id=eq.${ids.sub}`);
    expect(await rows.json()).toEqual([]);
    const drafts = await asClient('client2', `rest/v1/form_drafts?user_id=eq.${userIdFor('client1')}`);
    expect(await drafts.json()).toEqual([]);

    const page = await as('client2');
    await openForm(page, ids.form, NAME);
    await expect(page.getByLabel('Customer name')).toHaveValue('');
  });

  test("client2 cannot read client1's uploaded file (Storage API with client2 token returns 403/404)", async () => {
    const own = await asClient('client1', `storage/v1/object/authenticated/build-sheets/${filePath}`);
    expect(own.status, 'control: the owner can read it').toBe(200);
    const other = await asClient('client2', `storage/v1/object/authenticated/build-sheets/${filePath}`);
    expect([400, 403, 404]).toContain(other.status);
  });

  // Known gap, issue #88 (open): build_sheets_insert_own lets a client insert
  // a row with any status directly through PostgREST, bypassing validation
  // and the submit RPC. Remove .fail (plain test()) once #88 is fixed.
  test.fail('client1 cannot insert or alter a submission directly through RLS (known bug #88)', async () => {
    const insert = await asClient('client1', 'rest/v1/build_sheets', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'return=representation' },
      body: JSON.stringify({ user_id: userIdFor('client1'), form_schema_id: ids.form, form_data: {}, status: 'approved' }),
    });
    const created = insert.ok ? await insert.json() : [];
    for (const row of created) await rest(`build_sheets?id=eq.${row.id}`, { method: 'DELETE' });
    expect(insert.ok, 'direct insert must be refused').toBe(false);

    await asClient('client1', `rest/v1/build_sheets?id=eq.${ids.sub}`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ status: 'approved' }),
    });
    expect((await submission(ids.sub)).status).toBe('submitted');
  });
});
