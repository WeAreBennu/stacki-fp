// Checklist section 7: Admin submissions and edit dialog (#84)
// Serial: the conflict tests share one submission between admin1 and admin2.

import { readFileSync } from 'node:fs';
import { removeForms } from './support/cleanup';
import { createForm, createSubmission, submission } from './support/data';
import { RUN_ID } from './support/env';
import { expect, test } from './support/fixtures';
import { formAData, FORM_A_STEPS } from './support/schemas';
import { bodyRows, openDialog, openSubmissions, row } from './support/submissions';

test.describe.configure({ mode: 'serial' });

const MARK = `${RUN_ID}-subs`;
const ids = { form: '', c1a: '', c1b: '', c2: '' };

test.beforeAll(async () => {
  ids.form = await createForm(`${MARK} form`, FORM_A_STEPS);
  ids.c1a = await createSubmission(ids.form, 'client1@acme.example.com', formAData(`${MARK} acme one`));
  ids.c1b = await createSubmission(ids.form, 'client1@acme.example.com', formAData(`${MARK} acme two`));
  ids.c2 = await createSubmission(ids.form, 'client2@globex.example.com', formAData(`${MARK} globex`), 'approved');
});
test.afterAll(async () => removeForms([ids.form]));

test.describe('7. Admin submissions and edit dialog (#84)', () => {
  test("admin1 `/admin/submissions` lists both clients' submissions with correct emails", async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await expect(row(page, ids.c1a)).toContainText('client1@acme.example.com');
    await expect(row(page, ids.c1b)).toContainText('client1@acme.example.com');
    await expect(row(page, ids.c2)).toContainText('client2@globex.example.com');
  });

  // NEW bug (no issue yet): every search returns 500. listSubmissions()
  // filters with `form_data::text.ilike...` inside .or(), which PostgREST
  // rejects (PGRST100 "failed to parse logic tree"), and the failed fetch
  // then leaves the permanent error screen. Remove .fail (plain test()) once fixed.
  test.fail('Search and status filters work, and combine (known bug #96)', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page, MARK);
    await expect(bodyRows(page)).toHaveCount(3);
    await page.getByRole('button', { name: 'approved', exact: true }).click();
    await expect(bodyRows(page)).toHaveCount(1);
    await expect(row(page, ids.c2)).toBeVisible();
    await page.getByRole('button', { name: 'approved', exact: true }).click();
    await page.getByRole('button', { name: 'submitted', exact: true }).click();
    await expect(bodyRows(page)).toHaveCount(2);
    await expect(row(page, ids.c2)).toHaveCount(0);
  });

  test('Status filters work on their own (search excluded, see above)', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await page.getByRole('button', { name: 'approved', exact: true }).click();
    await expect(row(page, ids.c2)).toBeVisible();
    await expect(row(page, ids.c1a)).toHaveCount(0);
    await page.getByRole('button', { name: 'approved', exact: true }).click();
    await page.getByRole('button', { name: 'submitted', exact: true }).click();
    await expect(row(page, ids.c1a)).toBeVisible();
    await expect(row(page, ids.c2)).toHaveCount(0);
  });

  test('Export CSV matches the filtered view', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await page.getByRole('button', { name: 'submitted', exact: true }).click();
    await expect(row(page, ids.c2)).toHaveCount(0);
    await expect(row(page, ids.c1a)).toBeVisible();
    const shown = (await bodyRows(page).locator('td:nth-child(2)').allInnerTexts()).map(t => t.replace('...', ''));
    const [download] = await Promise.all([
      page.waitForEvent('download'),
      page.getByRole('button', { name: 'Export CSV' }).click(),
    ]);
    const lines = readFileSync(await download.path(), 'utf8').trim().split('\n');
    expect(lines[0]).toBe('ID,User Email,Status,Created At,Company');
    const exported = lines.slice(1).map(l => l.split(',')[0].replace(/"/g, ''));
    expect(exported.map(id => id.slice(0, 8)).sort()).toEqual(shown.sort());
    expect(exported).toEqual(expect.arrayContaining([ids.c1a, ids.c1b]));
    expect(exported).not.toContain(ids.c2);
  });

  test('Bulk-select two rows, bulk status update applies to both', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await row(page, ids.c1a).getByRole('checkbox').check();
    await row(page, ids.c1b).getByRole('checkbox').check();
    await expect(page.getByText('2 submissions selected')).toBeVisible();
    await page.getByRole('combobox').selectOption('under_review');
    await page.getByRole('button', { name: 'Update Status' }).click();
    await expect(row(page, ids.c1a)).toContainText('under review');
    await expect(row(page, ids.c1b)).toContainText('under review');
    expect((await submission(ids.c1a)).status).toBe('under_review');
    expect((await submission(ids.c1b)).status).toBe('under_review');
  });

  test('Open a submission, change status, blank edit reason, Save - blocked "Edit reason is required"', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    const dialog = await openDialog(page, ids.c1a);
    await dialog.getByLabel('Status').selectOption('approved');
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByText('Edit reason is required')).toBeVisible();
    expect((await submission(ids.c1a)).status).toBe('under_review');
  });

  test('With reason - saves, dialog closes, list shows new status', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    const dialog = await openDialog(page, ids.c1a);
    await dialog.getByLabel('Status').selectOption('approved');
    await dialog.getByLabel('Reason for this edit').fill(`${MARK} approve`);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();
    await expect(row(page, ids.c1a)).toContainText('approved');
    expect((await submission(ids.c1a)).status).toBe('approved');
  });

  test('**Conflict**: admin1 and admin2 (separate profiles) open the same submission. admin1 saves a change. admin2 then saves - 409 conflict shown with latest data, no silent overwrite', async ({ as }) => {
    const [p1, p2] = [await as('admin1'), await as('admin2')];
    await openSubmissions(p1);
    await openSubmissions(p2);
    const [d1, d2] = [await openDialog(p1, ids.c1b), await openDialog(p2, ids.c1b)];

    await d1.getByLabel('Status').selectOption('rejected');
    await d1.getByLabel('Reason for this edit').fill(`${MARK} admin1 rejects`);
    await d1.getByRole('button', { name: 'Save' }).click();
    await expect(d1).toBeHidden();

    await d2.getByLabel('Review notes').fill(`${MARK} admin2 notes`);
    await d2.getByLabel('Reason for this edit').fill(`${MARK} admin2 edit`);
    const res = p2.waitForResponse(r => r.url().includes(`/api/submissions/${ids.c1b}`) && r.request().method() === 'PATCH');
    await d2.getByRole('button', { name: 'Save' }).click();
    expect((await res).status()).toBe(409);
    await expect(d2.getByText('Submission has been modified since you loaded it')).toBeVisible();
    await expect(d2.getByText('Status: rejected')).toBeVisible();

    const latest = await submission(ids.c1b);
    expect(latest.status).toBe('rejected');
    expect(latest.review_notes).toBeNull();
  });

  // NEW bug (no issue yet): after a 409 the list is not refetched, so
  // closing and reopening the dialog shows the stale row (old notes, old
  // version) and the next save conflicts again; only a page reload helps.
  // The 409 body carries `current`, but it is only rendered in the alert.
  // Remove .fail (plain test()) once fixed.
  test.fail('After the conflict, reopening shows the latest state (known bug #97)', async ({ as, api }) => {
    const page = await as('admin2');
    await openSubmissions(page);
    let dialog = await openDialog(page, ids.c2);
    // admin1 edits in the meantime, then admin2 saves the stale copy.
    const before = await submission(ids.c2);
    const edit = await api('admin1', 'PATCH', `/api/submissions/${ids.c2}`, {
      review_notes: `${MARK} admin1 notes`, edit_reason: `${MARK} admin1`, expected_version: before.version,
    });
    expect(edit.status()).toBe(200);
    await dialog.getByLabel('Status').selectOption('rejected');
    await dialog.getByLabel('Reason for this edit').fill(`${MARK} admin2 stale`);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog.getByText('Submission has been modified since you loaded it')).toBeVisible();
    await dialog.getByRole('button', { name: 'Close' }).first().click();
    await expect(dialog).toBeHidden();

    // Reopen from the same list, without reloading the page.
    dialog = await openDialog(page, ids.c2);
    await expect(dialog.getByLabel('Review notes')).toHaveValue(`${MARK} admin1 notes`);
    await expect(dialog.getByText(String(before.version + 1), { exact: true })).toBeVisible();
  });

  test('After the conflict, reloading the page and reopening shows the latest state', async ({ as }) => {
    const page = await as('admin2');
    await openSubmissions(page);
    const dialog = await openDialog(page, ids.c1b);
    const latest = await submission(ids.c1b);
    await expect(dialog.getByLabel('Status')).toHaveValue(latest.status);
    await expect(dialog.getByText(String(latest.version), { exact: true })).toBeVisible();
  });
});
