// QA Map canvas, "Bugs" group. Each test asserts the behaviour the canvas
// asks for and carries its [QA-MAP:...] tag, so `--grep QA-MAP` lists what
// still fails. The page-wide separator check lives in 18-page-baseline;
// here it is pinned to the two places the canvas shows.

import type { Page } from '@playwright/test';
import { removeForms } from './support/cleanup';
import { createForm, createSubmission, formPath, submission } from './support/data';
import { RUN_ID } from './support/env';
import { expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { emptySeparatorBands, UUID } from './support/layout';
import { formAData, FORM_A_STEPS } from './support/schemas';
import { openDialog, openSubmissions } from './support/submissions';
import type { FormStep } from '../../../src/lib/forms/types';

const MARK = `${RUN_ID}-qamap`;
const FORM = `${MARK} form`;

// Two steps, three fields: the list card must say so.
const STEPS: FormStep[] = [
  { id: 'one', title: 'One', fields: [
    { id: 'note', type: 'text', label: 'Note', validation: { required: true } },
    { id: 'qty', type: 'number', label: 'Quantity' },
  ] },
  { id: 'two', title: 'Two', fields: [{ id: 'extra', type: 'text', label: 'Extra' }] },
];

const ids = { form: '', subs: '', sub1: '', sub2: '' };

test.beforeAll(async () => {
  ids.form = await createForm(FORM, STEPS);
  ids.subs = await createForm(`${MARK} subs`, FORM_A_STEPS);
  ids.sub1 = await createSubmission(ids.subs, 'client2@globex.example.com', formAData(`${MARK} one`));
  ids.sub2 = await createSubmission(ids.subs, 'client2@globex.example.com', formAData(`${MARK} two`));
});
test.afterAll(async () => removeForms([ids.form, ids.subs]));

const card = (page: Page, name: string) =>
  page.locator('div.rounded-lg').filter({ has: page.getByText(name, { exact: true }) }).last();

const stat = (page: Page, name: string, label: string) =>
  card(page, name).locator('dl > div').filter({ has: page.locator('dt', { hasText: new RegExp(`^${label}$`, 'i') }) }).locator('dd');

async function openFormList(page: Page) {
  await page.goto('/dev/forms');
  await waitForAccessCheck(page);
  await waitForHydration(page);
}

async function openEditor(page: Page) {
  await page.goto(await formPath(ids.form, true));
  await waitForAccessCheck(page);
  await waitForHydration(page);
}

test.describe('19. QA Map bugs', () => {
  test('[QA-MAP:separators] the users page header has no empty band between rules', async ({ as }) => {
    const page = await as('admin1');
    await page.goto('/admin/users');
    await waitForAccessCheck(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Users' })).toBeVisible();
    await expect(page.locator('tbody tr').first()).toBeVisible();
    expect(await emptySeparatorBands(page.getByRole('main'))).toEqual([]);
  });

  test('[QA-MAP:separators] a field card in the form editor has no empty band between rules', async ({ as }) => {
    const page = await as('dev1');
    await openEditor(page);
    await expect(page.locator('#field-type-note')).toBeVisible();
    expect(await emptySeparatorBands(page.locator('body'))).toEqual([]);
  });

  test('[QA-MAP:steps-count] a form card counts its steps and fields', async ({ as }) => {
    const page = await as('dev1');
    await openFormList(page);
    await expect(stat(page, FORM, 'Steps')).toHaveText('2');
    await expect(stat(page, FORM, 'Fields')).toHaveText('3');
  });

  test('[QA-MAP:steps-count] the QP Build Sheet flow card counts its steps and fields (not 0 and 0)', async ({ as }) => {
    const page = await as('dev1');
    await openFormList(page);
    await expect(card(page, 'QP Build Sheet')).toBeVisible();
    await expect(stat(page, 'QP Build Sheet', 'Steps')).not.toHaveText('0');
    await expect(stat(page, 'QP Build Sheet', 'Fields')).not.toHaveText('0');
  });

  test('[QA-MAP:assign-access-names] picking a client in Assign access shows their email, not their id', async ({ as }) => {
    const page = await as('dev1');
    await openFormList(page);
    await card(page, FORM).getByRole('button', { name: /assign access/i }).click();
    const dialog = page.getByRole('dialog', { name: new RegExp(`manage access: ${FORM}`, 'i') });
    await expect(dialog.getByText('Loading...')).toHaveCount(0);

    const picker = dialog.getByRole('combobox', { name: 'Client' });
    await picker.click();
    await page.getByRole('option', { name: 'client1@acme.example.com' }).click();

    await expect(picker).toContainText('client1@acme.example.com');
    await expect(picker).not.toHaveText(UUID);
    await dialog.getByRole('button', { name: 'Done' }).click();
  });

  test('[QA-MAP:type-dropdown] every field type is fully visible in the Type dropdown, Unit and Repeatable included', async ({ as }) => {
    const page = await as('dev1');
    await openEditor(page);
    await page.locator('#field-type-note').click();
    const listbox = page.getByRole('listbox');
    await expect(listbox).toBeVisible();

    for (const name of [/^Unit/, /^Repeatable rows/]) {
      await expect(listbox.getByRole('option', { name })).toBeInViewport({ ratio: 1 });
    }
    const clipped = await listbox.getByRole('option').evaluateAll((options) =>
      options
        .filter((o) => [o, ...o.querySelectorAll('*')].some((el) => el.scrollWidth > el.clientWidth + 1))
        .map((o) => o.textContent?.trim()),
    );
    expect(clipped).toEqual([]);
  });

  test('[QA-MAP:reason-not-required] Submitted to Under review saves without an edit reason', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page, MARK);
    const dialog = await openDialog(page, ids.sub1);
    await dialog.getByLabel('Status').selectOption('under_review');
    await dialog.getByRole('button', { name: 'Save' }).click();

    await expect(dialog).toBeHidden();
    expect((await submission(ids.sub1)).status).toBe('under_review');
  });

  test('[QA-MAP:reason-not-required] the API accepts Submitted to Under review without an edit reason', async ({ api }) => {
    const before = await submission(ids.sub2);
    expect(before.status).toBe('submitted');
    const res = await api('admin1', 'PATCH', `/api/submissions/${ids.sub2}`, {
      status: 'under_review', expected_version: before.version,
    });
    expect(res.status()).toBe(200);
    expect((await submission(ids.sub2)).status).toBe('under_review');
  });

  test('[QA-MAP:submission-errors] a failed save marks the field in error and names the problem next to it', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page, MARK);
    const dialog = await openDialog(page, ids.sub2);
    await dialog.getByLabel('Status').selectOption('approved');
    await dialog.getByRole('button', { name: 'Save' }).click();

    const reason = dialog.getByLabel('Reason for this edit');
    await expect(reason).toHaveAttribute('aria-invalid', 'true');
    await expect(reason).toHaveAccessibleDescription(/required/i);
    expect((await submission(ids.sub2)).status).not.toBe('approved');
  });

  test('[QA-MAP:scroll-to-required] saving from the bottom of the dialog scrolls to and focuses the field in error', async ({ as }) => {
    const page = await as('admin1');
    // Short enough that the dialog scrolls, as it does with a full build sheet.
    await page.setViewportSize({ width: 1280, height: 480 });
    await openSubmissions(page, MARK);
    const dialog = await openDialog(page, ids.sub2);
    await dialog.getByLabel('Status').selectOption('approved');
    await dialog.evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(dialog.getByLabel('Reason for this edit')).not.toBeInViewport();

    await dialog.getByRole('button', { name: 'Save' }).click();

    const reason = dialog.getByLabel('Reason for this edit');
    await expect(reason).toBeFocused();
    await expect(reason).toBeInViewport();
  });
});
