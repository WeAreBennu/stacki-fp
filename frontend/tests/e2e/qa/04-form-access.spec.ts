// Checklist section 4: Form access (#82)

import type { Page } from '@playwright/test';
import { ACCOUNTS } from './support/accounts';
import { removeForms } from './support/cleanup';
import { createForm, grant, grantedEmails, revoke, formPath } from './support/data';
import { RUN_ID } from './support/env';
import { expect, test, waitForAccessCheck } from './support/fixtures';
import { FORM_A_STEPS, TINY } from './support/schemas';

const A = `${RUN_ID} access A`;
const B = `${RUN_ID} access B`;
const ids = { A: '', B: '' };
const { client1, client2 } = ACCOUNTS;

test.beforeAll(async () => {
  ids.A = await createForm(A, FORM_A_STEPS);
  ids.B = await createForm(B, TINY);
});
test.afterAll(async () => removeForms([ids.A, ids.B]));

async function ensureGrants() {
  await Promise.all([grant(ids.A, client1.email), grant(ids.B, client1.email), grant(ids.A, client2.email)]);
}

async function openAccessDialog(page: Page, formName: string) {
  const card = page.locator('div.rounded-lg').filter({ has: page.getByText(formName, { exact: true }) }).last();
  await card.getByRole('button', { name: 'Assign Access' }).click();
  const dialog = page.getByRole('dialog', { name: `Manage Access: ${formName}` });
  await expect(dialog.getByText('Loading...')).toHaveCount(0);
  return dialog;
}

async function grantInDialog(page: Page, formName: string, emails: string[]) {
  const dialog = await openAccessDialog(page, formName);
  for (const email of emails) {
    await dialog.getByRole('combobox').click();
    await page.getByRole('option', { name: email }).click();
    await dialog.getByRole('button', { name: 'Grant' }).click();
    await expect(dialog.getByRole('listitem').filter({ hasText: email })).toBeVisible();
  }
  await dialog.getByRole('button', { name: 'Done' }).click();
}

async function expectBlocked(page: Page, formId: string, formName: string) {
  await page.goto(await formPath(formId));
  await waitForAccessCheck(page);
  const alert = page.getByRole('alert');
  await expect(alert).toBeVisible();
  await expect(alert).toHaveText('You do not have access to this form Back to your forms');
  await expect(page.getByRole('heading', { name: formName })).toHaveCount(0);

  await alert.getByRole('link', { name: 'Back to your forms' }).click();
  await expect(page).toHaveURL(/\/forms$/);
}

test.describe('4. Form access (#82)', () => {
  test('Assign Access: grant client1 to Form A and B, client2 to Form A only, client3 nothing', async ({ as }) => {
    const page = await as('dev1');
    await page.goto('/dev/forms');
    await grantInDialog(page, A, [client1.email, client2.email]);
    await grantInDialog(page, B, [client1.email]);
    expect(await grantedEmails(ids.A)).toEqual([client1.email, client2.email].sort());
    expect(await grantedEmails(ids.B)).toEqual([client1.email]);
  });

  test('client1 `/forms` lists A and B; client2 lists only A; client3 sees an empty state', async ({ as }) => {
    await ensureGrants();
    const listFor = async (key: 'client1' | 'client2' | 'client3') => {
      const page = await as(key);
      await page.goto('/forms');
      await expect(page.getByRole('heading', { name: 'Build sheets', level: 1 })).toBeVisible();
      return page;
    };
    const p1 = await listFor('client1');
    await expect(p1.getByText(A, { exact: true })).toBeVisible();
    await expect(p1.getByText(B, { exact: true })).toBeVisible();
    const p2 = await listFor('client2');
    await expect(p2.getByText(A, { exact: true })).toBeVisible();
    await expect(p2.getByText(B, { exact: true })).toHaveCount(0);
    const p3 = await listFor('client3');
    await expect(p3.getByText('No build sheets yet. QP will add yours when your account is set up.')).toBeVisible();
  });

  test("client2 opens Form B's direct URL `/forms/{B-id}` - blocked (403 message), not just hidden", async ({ as, api }) => {
    await ensureGrants();
    expect((await api('client2', 'GET', `/api/forms/${ids.B}`)).status()).toBe(403);
    await expectBlocked(await as('client2'), ids.B, B);
  });

  test("client3 opens Form A's direct URL - blocked", async ({ as, api }) => {
    expect((await api('client3', 'GET', `/api/forms/${ids.A}`)).status()).toBe(403);
    await expectBlocked(await as('client3'), ids.A, A);
  });

  test('Revoke client2 from Form A - on reload client2 loses it from the list and the direct URL is blocked', async ({ as }) => {
    await ensureGrants();
    const dev = await as('dev1');
    await dev.goto('/dev/forms');
    const dialog = await openAccessDialog(dev, A);
    await dialog.getByRole('listitem').filter({ hasText: client2.email }).getByRole('button', { name: 'Revoke' }).click();
    await expect(dialog.getByRole('listitem').filter({ hasText: client2.email })).toHaveCount(0);
    expect(await grantedEmails(ids.A)).toEqual([client1.email]);

    const page = await as('client2');
    await page.goto('/forms');
    await expect(page.getByRole('heading', { name: 'Build sheets', level: 1 })).toBeVisible();
    await expect(page.getByText(A, { exact: true })).toHaveCount(0);
    await expectBlocked(page, ids.A, A);
    await revoke(ids.A, client2.email);
  });
});
