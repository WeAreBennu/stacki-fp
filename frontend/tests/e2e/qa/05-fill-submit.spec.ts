// Checklist section 5: Fill-out and submit (#77, #81, #85)

import { userIdFor } from './support/auth';
import { removeForms, removeUploads } from './support/cleanup';
import { createForm, drafts, grant, submissionsFor } from './support/data';
import { storage } from './support/db';
import { RUN_ID } from './support/env';
import { expect, test } from './support/fixtures';
import { fillFormADetails, next, openForm, saveDraft, submit, SUCCESS } from './support/fill';
import { FORM_A_STEPS, FORM_A_STRICT_STEPS, SINGLE_STEP } from './support/schemas';

const NAME = `${RUN_ID} fill A`;
const SINGLE = `${RUN_ID} fill single`;
const STRICT = `${RUN_ID} fill strict`;
const ids = { A: '', single: '', strict: '' };
const uploads: string[] = [];
const PDF = { name: `${RUN_ID}-drawing.pdf`, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%e2e\n') };

test.beforeAll(async () => {
  ids.A = await createForm(NAME, FORM_A_STEPS);
  ids.single = await createForm(SINGLE, SINGLE_STEP);
  ids.strict = await createForm(STRICT, FORM_A_STRICT_STEPS);
  await Promise.all([grant(ids.A, 'client1@acme.example.com'), grant(ids.A, 'client2@globex.example.com'),
    grant(ids.single, 'client1@acme.example.com'), grant(ids.strict, 'client1@acme.example.com')]);
});
test.afterAll(async () => {
  await removeUploads(uploads);
  await removeForms([ids.A, ids.single, ids.strict]);
});

test.describe('5. Fill-out and submit (#77, #81, #85)', () => {
  test('client1 starts Form A, fills a few fields, refreshes - data restored from draft', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.A, NAME);
    await fillFormADetails(page, { customer: `${RUN_ID} draft` });
    await saveDraft(page);
    await page.reload();
    await expect(page.getByLabel('Customer name')).toHaveValue(`${RUN_ID} draft`);
    await expect(page.getByLabel('Quantity')).toHaveValue('25');
    await expect(page.getByRole('checkbox', { name: 'Back grinding' })).toBeChecked();
  });

  test('Revisit the form several times - Studio `form_drafts` shows one row for client1 + Form A', async ({ as }) => {
    const page = await as('client1');
    for (let visit = 1; visit <= 3; visit++) {
      await openForm(page, ids.A, NAME);
      await page.getByLabel('Customer name').fill(`${RUN_ID} visit ${visit}`);
      await saveDraft(page);
    }
    const rows = await drafts(ids.A, userIdFor('client1'));
    expect(rows).toHaveLength(1);
    expect(rows[0].data.details.customer_name).toBe(`${RUN_ID} visit 3`);
  });

  test('Submit with the required checkbox group empty - visible validation error, not a silent no-op', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.single, SINGLE);
    await submit(page);
    await expect(page.getByText('Services Required is required')).toBeVisible();
    await expect(page.getByText(SUCCESS)).toHaveCount(0);
  });

  test('`showIf` on a checkbox group: field appears and disappears as items change (#90)', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.strict, STRICT);
    await fillFormADetails(page, { customer: `${RUN_ID} checkbox showif`, services: ['Dicing'] });
    await next(page, 'Extras');
    await expect(page.getByLabel('Dicing notes')).toBeVisible();
    await page.getByRole('button', { name: 'Previous' }).click();
    await page.getByRole('checkbox', { name: 'Dicing' }).uncheck();
    await page.getByRole('checkbox', { name: 'Assembly' }).check();
    await next(page, 'Extras');
    await expect(page.getByLabel('Dicing notes')).toHaveCount(0);
  });

  // Show/hide is fixed by #90 (test above). Still blocked by a NEW bug: step
  // validation checks hidden fields too (stepValidation ignores showIf), so a
  // hidden required field makes Submit a silent no-op. Remove .fail (plain test()) once
  // that is fixed.
  test.fail("`showIf` field appears/disappears as the checkbox group changes; hidden required field doesn't block submit (known bug #95)", async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.strict, STRICT);
    await fillFormADetails(page, { customer: `${RUN_ID} showif`, services: ['Dicing'] });
    await next(page, 'Extras');
    await expect(page.getByLabel('Dicing notes')).toBeVisible();
    await page.getByRole('button', { name: 'Previous' }).click();
    await page.getByRole('checkbox', { name: 'Dicing' }).uncheck();
    await page.getByRole('checkbox', { name: 'Assembly' }).check();
    await next(page, 'Extras');
    await expect(page.getByLabel('Dicing notes')).toHaveCount(0);
    await submit(page);
    await expect(page.getByText(SUCCESS)).toBeVisible();
  });

  test('`showIf` on a radio group: field appears and disappears as the answer changes', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.strict, STRICT);
    await fillFormADetails(page, { customer: `${RUN_ID} radio showif`, priority: 'Rush' });
    await next(page, 'Extras');
    await expect(page.getByLabel('Rush reason')).toBeVisible();
    await page.getByRole('button', { name: 'Previous' }).click();
    await page.getByRole('radio', { name: 'Standard' }).check();
    await next(page, 'Extras');
    await expect(page.getByLabel('Rush reason')).toHaveCount(0);
  });

  // NEW bug (no issue yet): with Rush reason and Dicing notes both hidden,
  // Submit does nothing and shows no message - the hidden required fields
  // fail client-side validation (stepValidation.ts ignores showIf) and their
  // errors have nowhere to render. Remove .fail (plain test()) once fixed.
  test.fail('Hidden required field (radio `showIf`) does not block submit (known bug #95)', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.strict, STRICT);
    await fillFormADetails(page, { customer: `${RUN_ID} hidden required`, priority: 'Standard' });
    await next(page, 'Extras');
    await expect(page.getByLabel('Rush reason')).toHaveCount(0);
    await submit(page);
    await expect(page.getByText(SUCCESS)).toBeVisible();
  });

  test('Unit field: enter a value in mm, switch unit, confirm conversion is correct', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.A, NAME);
    const conversions = page.getByRole('status');
    await page.getByPlaceholder('Value').fill('2');
    await expect(conversions.getByRole('listitem')).toHaveText(['2 Millimeters', '2000 Microns', '78.74 Mils']);
    // The unit input and dropdown have no accessible name (Label htmlFor
    // points at an id neither element has), so select by placeholder/order.
    const unit = page.getByRole('combobox').first();
    await expect(unit).toContainText('mm');
    await unit.click();
    await page.getByRole('option', { name: 'Microns' }).click();
    await expect(conversions.getByRole('listitem')).toHaveText(['0.002 Millimeters', '2 Microns', '0.07874 Mils']);
  });

  test('File field: upload a PDF - file name shows; refresh - still there (draft stored metadata, not `{}`)', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.A, NAME);
    await page.getByLabel('Drawing').setInputFiles(PDF);
    await expect(page.getByRole('listitem').filter({ hasText: PDF.name })).toBeVisible();
    await saveDraft(page);
    await page.reload();
    await expect(page.getByRole('button', { name: `Remove ${PDF.name}` })).toBeVisible();
    const [row] = await drafts(ids.A, userIdFor('client1'));
    expect(row.data.details.drawing).toMatchObject({ name: PDF.name, size: PDF.buffer.length });
    uploads.push(row.data.details.drawing.path);
  });

  test('Studio > Storage > `build-sheets`: file is under `<client1 user id>/...`', async () => {
    const [row] = await drafts(ids.A, userIdFor('client1'));
    const path: string = row.data.details.drawing.path;
    expect(path.startsWith(`${userIdFor('client1')}/${ids.A}/drawing/`)).toBe(true);
    const res = await storage(`object/build-sheets/${path}`);
    expect(res.status).toBe(200);
  });

  test('Submit - clear success state; Studio `form_drafts` row for this form is gone (atomic submit)', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.A, NAME);
    await fillFormADetails(page, { customer: `${RUN_ID} submit` });
    await saveDraft(page);
    expect(await drafts(ids.A, userIdFor('client1'))).toHaveLength(1);
    await next(page, 'Extras');
    await submit(page);
    await expect(page.getByText(SUCCESS)).toBeVisible();
    expect(await drafts(ids.A, userIdFor('client1'))).toHaveLength(0);
    const subs = await submissionsFor(ids.A);
    expect(subs.some(s => s.form_data.details.customer_name === `${RUN_ID} submit`)).toBe(true);
  });

  test('DevTools > Network > Offline, then Submit - an error alert is shown; go online, retry succeeds', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, ids.A, NAME);
    await fillFormADetails(page, { customer: `${RUN_ID} offline` });
    await next(page, 'Extras');
    await page.context().setOffline(true);
    await submit(page);
    await expect(page.getByRole('alert').filter({ hasText: /fetch|network/i })).toBeVisible();
    await page.context().setOffline(false);
    await submit(page);
    await expect(page.getByText(SUCCESS)).toBeVisible();
  });

  test('client2 fills and submits Form A so there are submissions from two clients', async ({ as }) => {
    const page = await as('client2');
    await openForm(page, ids.A, NAME);
    await fillFormADetails(page, { customer: `${RUN_ID} client2` });
    await next(page, 'Extras');
    await submit(page);
    await expect(page.getByText(SUCCESS)).toBeVisible();
    const users = new Set((await submissionsFor(ids.A)).map(s => s.user_id));
    expect(users).toEqual(new Set([userIdFor('client1'), userIdFor('client2')]));
  });
});
