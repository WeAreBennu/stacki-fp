// Features no other spec reaches: form revisions and rollback, deleting a
// form, and the API refusing roles that may not call it.

import { removeForms } from './support/cleanup';
import { createForm, createSubmission } from './support/data';
import { rest } from './support/db';
import { RUN_ID } from './support/env';
import { expect, test } from './support/fixtures';
import { formAData, FORM_A_STEPS, TINY } from './support/schemas';
import type { FormStep } from '../../../src/lib/forms/types';

test.describe.configure({ mode: 'serial' });

const MARK = `${RUN_ID}-gaps`;
const V2: FormStep[] = [
  { id: 'main', title: 'Main', fields: [
    { id: 'note', type: 'text', label: 'Note' },
    { id: 'added', type: 'text', label: 'Added in v2' },
  ] },
];

const ids = { api: '', fixture: '', sub: '' };
const created: string[] = [];

test.beforeAll(async () => {
  ids.fixture = await createForm(`${MARK} fixture`, FORM_A_STEPS);
  ids.sub = await createSubmission(ids.fixture, 'client1@acme.example.com', formAData(`${MARK} sub`));
  created.push(ids.fixture);
});
test.afterAll(async () => removeForms(created));

const fieldIds = (steps: FormStep[]) => steps.flatMap((s) => s.fields.map((f) => f.id));

test.describe('21. Form revisions and rollback', () => {
  test('dev1 creates a form through the API', async ({ api }) => {
    const res = await api('dev1', 'POST', '/api/forms/create', { name: `${MARK} revisions`, steps: TINY });
    expect(res.status()).toBe(201);
    ids.api = (await res.json()).id;
    expect(ids.api).toBeTruthy();
    created.push(ids.api);
  });

  test('an update makes a second revision, and both are listed', async ({ api }) => {
    const res = await api('dev1', 'PUT', `/api/forms/${ids.api}/update`, {
      name: `${MARK} revisions`, steps: V2, edit_reason: `${MARK} add a field`,
    });
    expect(res.status()).toBe(200);

    const list = await api('dev1', 'GET', `/api/forms/${ids.api}/versions`);
    expect(list.status()).toBe(200);
    const { versions } = await list.json();
    expect(versions.map((v: { revision: number }) => v.revision).sort()).toEqual([1, 2]);
  });

  test('rolling back to revision 1 restores its fields as a new revision', async ({ api }) => {
    const res = await api('dev1', 'POST', `/api/forms/${ids.api}/rollback`, { revision: 1, edit_reason: `${MARK} undo` });
    expect(res.status()).toBe(200);

    const [row] = await rest<{ schema: { steps: FormStep[] } }[]>(`form_schemas?id=eq.${ids.api}&select=schema`);
    expect(fieldIds(row.schema.steps)).toEqual(fieldIds(TINY));
    const { versions } = await (await api('dev1', 'GET', `/api/forms/${ids.api}/versions`)).json();
    expect(versions).toHaveLength(3);
  });

  test('rolling back to a revision that does not exist is a 404', async ({ api }) => {
    const res = await api('dev1', 'POST', `/api/forms/${ids.api}/rollback`, { revision: 99 });
    expect(res.status()).toBe(404);
  });

  test('admins and clients may not update, list revisions of, or roll back a form', async ({ api }) => {
    for (const key of ['admin1', 'client1'] as const) {
      expect((await api(key, 'PUT', `/api/forms/${ids.api}/update`, { name: 'x', steps: TINY })).status()).toBe(403);
      expect((await api(key, 'GET', `/api/forms/${ids.api}/versions`)).status()).toBe(403);
      expect((await api(key, 'POST', `/api/forms/${ids.api}/rollback`, { revision: 1 })).status()).toBe(403);
    }
  });
});

test.describe('21. Deleting a form', () => {
  test('admins and clients may not delete a form', async ({ api }) => {
    expect((await api('admin1', 'DELETE', `/api/forms/${ids.api}`)).status()).toBe(403);
    expect((await api('client1', 'DELETE', `/api/forms/${ids.api}`)).status()).toBe(403);
  });

  // DELETE is a soft delete: the row gets deleted_at, revisions and submissions stay.
  test('deleting a form with submissions keeps the submissions and hides the form from clients', async ({ api }) => {
    expect((await api('dev1', 'DELETE', `/api/forms/${ids.fixture}`)).status()).toBe(204);
    expect(await rest(`build_sheets?id=eq.${ids.sub}&select=id`)).toHaveLength(1);
    const [row] = await rest<{ deleted_at: string | null }[]>(`form_schemas?id=eq.${ids.fixture}&select=deleted_at`);
    expect(row.deleted_at).not.toBeNull();
    expect((await api('client1', 'GET', '/api/forms')).status()).toBe(200);
    const forms = await (await api('client1', 'GET', '/api/forms')).json();
    expect(JSON.stringify(forms)).not.toContain(ids.fixture);
  });

  test('dev1 deletes an unused form, and it leaves the form list', async ({ api, as }) => {
    expect((await api('dev1', 'DELETE', `/api/forms/${ids.api}`)).status()).toBe(204);
    const page = await as('dev1');
    await page.goto('/dev/forms');
    await expect(page.getByText(`${MARK} revisions`, { exact: true })).toHaveCount(0);
  });

  test('the form builder offers Delete for an unused form', async ({ as }) => {
    const id = await createForm(`${MARK} delete in ui`, TINY);
    created.push(id);
    const [{ slug }] = await rest<{ slug: string }[]>(`form_schemas?id=eq.${id}&select=slug`);
    const page = await as('dev1');
    await page.goto(`/dev/forms/${slug}/edit`);
    await expect(page.getByRole('button', { name: /delete form/i })).toBeVisible();
  });
});

test.describe('21. API refuses clients', () => {
  const STAFF_ONLY: [string, string][] = [
    ['GET', '/api/users'],
    ['GET', '/api/audit'],
    ['GET', '/api/submissions'],
    ['GET', '/api/health/detailed'],
  ];

  for (const [method, path] of STAFF_ONLY) {
    test(`client1 ${method} ${path} is refused`, async ({ api }) => {
      expect((await api('client1', method as 'GET', path)).status()).toBe(403);
    });
  }

  test('client1 cannot read or change who has access to a form', async ({ api }) => {
    expect((await api('client1', 'GET', `/api/forms/${ids.fixture}/permissions`)).status()).toBe(403);
    expect((await api('client1', 'POST', `/api/forms/${ids.fixture}/permissions`, { user_id: 'x' })).status()).toBe(403);
  });

  test('client2 cannot read another client\'s submission versions', async ({ api }) => {
    expect([403, 404]).toContain((await api('client2', 'GET', `/api/submissions/${ids.sub}/versions`)).status());
  });
});
