// Checklist section 17: /admin/users beyond section 10 - creating a user
// in the UI, deleting one through the confirmation dialog, staff not being
// able to delete or deactivate themselves, and accessibility.
// Serial: the delete tests remove the user the create test made.

import type { Page } from '@playwright/test';
import { ACCOUNTS } from './support/accounts';
import { authAdmin, authUserExists, profileByEmail, rest } from './support/db';
import { RUN_ID } from './support/env';
import { axeViolations, expect, test, waitForAccessCheck } from './support/fixtures';

test.describe.configure({ mode: 'serial' });

const NEW_EMAIL = `${RUN_ID}-newuser@example.com`.toLowerCase();

async function openUsers(page: Page) {
  await page.goto('/admin/users');
  await waitForAccessCheck(page);
  await expect(page.getByText('Loading users...')).toHaveCount(0);
  await expect(page.getByRole('heading', { level: 1, name: 'Users' })).toBeVisible();
}

const userRow = (page: Page, email: string) =>
  page.getByRole('row').filter({ has: page.getByText(email, { exact: true }) });

test.afterAll(async () => {
  // If a test failed before the UI delete, remove the account directly.
  const rows = await rest<{ id: string }[]>(`profiles?email=eq.${encodeURIComponent(NEW_EMAIL)}&select=id`);
  for (const { id } of rows) {
    await rest(`profiles?id=eq.${id}`, { method: 'DELETE' });
    await authAdmin(`users/${id}`, { method: 'DELETE' }).catch(() => {});
  }
});

test.describe('17. User management page', () => {
  test('the page and the create dialog pass an axe WCAG 2.1 AA scan', async ({ as }) => {
    const page = await as('admin1');
    await openUsers(page);
    expect(await axeViolations(page, 'main')).toEqual([]);
    await page.getByRole('button', { name: 'Create user' }).click();
    await expect(page.getByRole('dialog', { name: 'Create user' })).toBeVisible();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
  });

  test('a weak password is refused with the rule it broke, and no account is made', async ({ as }) => {
    const page = await as('admin1');
    await openUsers(page);
    await page.getByRole('button', { name: 'Create user' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create user' });
    await dialog.getByLabel('Email').fill(NEW_EMAIL);
    await dialog.getByLabel('Role').selectOption('admin');
    await dialog.getByLabel('Password').fill('short');
    await dialog.getByRole('button', { name: 'Create User' }).click();

    await expect(dialog.getByRole('alert')).toHaveText('Password must be at least 12 characters');
    expect(await authUserExists(NEW_EMAIL)).toBe(false);
  });

  test('Create user adds an active account with the chosen role and company', async ({ as }) => {
    const page = await as('admin1');
    await openUsers(page);
    await page.getByRole('button', { name: 'Create user' }).click();
    const dialog = page.getByRole('dialog', { name: 'Create user' });
    await dialog.getByLabel('Email').fill(NEW_EMAIL);
    await dialog.getByLabel('Role').selectOption('client');
    // Clients have no password: the field only exists for staff roles.
    await expect(dialog.getByLabel('Password')).toHaveCount(0);
    await dialog.getByLabel('Company name').fill(`${RUN_ID} Optics`);
    await dialog.getByRole('button', { name: 'Create User' }).click();

    // A client gets an invite email (see 22-email-links for the link itself).
    await expect(page.getByRole('status')).toHaveText(`Created ${NEW_EMAIL}. An invite email is on its way.`);
    await expect(dialog).toHaveCount(0);
    const row = userRow(page, NEW_EMAIL);
    await expect(row.getByRole('cell').nth(1)).toHaveText('client');
    await expect(row).toContainText(`${RUN_ID} Optics`);
    await expect(row).toContainText('Active');

    const profile = await profileByEmail(NEW_EMAIL);
    expect(profile).toMatchObject({ role: 'client', is_active: true, company_name: `${RUN_ID} Optics` });
  });

  test('Delete asks first: Cancel keeps the account, and the dialog passes axe', async ({ as }) => {
    const page = await as('admin1');
    await openUsers(page);
    await userRow(page, NEW_EMAIL).getByRole('button', { name: `Delete ${NEW_EMAIL}` }).click();

    const dialog = page.getByRole('dialog', { name: 'Delete this user?' });
    await expect(dialog).toContainText(`${NEW_EMAIL} will be removed with their sign-in`);
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await dialog.getByRole('button', { name: 'Cancel' }).click();

    await expect(dialog).toHaveCount(0);
    await expect(userRow(page, NEW_EMAIL)).toBeVisible();
    expect(await authUserExists(NEW_EMAIL)).toBe(true);
  });

  test('confirming Delete removes the profile and the sign-in', async ({ as }) => {
    const page = await as('admin1');
    await openUsers(page);
    await userRow(page, NEW_EMAIL).getByRole('button', { name: `Delete ${NEW_EMAIL}` }).click();
    await page.getByRole('dialog', { name: 'Delete this user?' }).getByRole('button', { name: 'Delete user' }).click();

    await expect(page.getByRole('status')).toHaveText(`Deleted ${NEW_EMAIL}`);
    await expect(userRow(page, NEW_EMAIL)).toHaveCount(0);
    expect(await authUserExists(NEW_EMAIL)).toBe(false);
    expect(await rest(`profiles?email=eq.${encodeURIComponent(NEW_EMAIL)}&select=id`)).toEqual([]);
  });

  test('your own row says "This is you" and has no Delete or Deactivate', async ({ as }) => {
    for (const key of ['admin1', 'dev1'] as const) {
      const page = await as(key);
      await openUsers(page);
      const own = userRow(page, ACCOUNTS[key].email);
      await expect(own).toContainText('This is you');
      await expect(own.getByRole('button')).toHaveCount(0);
    }
  });

  test('the API refuses to delete or deactivate your own account', async ({ api }) => {
    const { id } = await profileByEmail(ACCOUNTS.admin1.email);

    const del = await api('admin1', 'DELETE', `/api/users/${id}`);
    expect(del.status()).toBe(400);
    expect(await del.json()).toEqual({ error: "You can't delete your own account" });

    const off = await api('admin1', 'POST', `/api/users/${id}/deactivate`);
    expect(off.status()).toBe(400);
    expect(await off.json()).toEqual({ error: "You can't deactivate your own account" });

    expect(await profileByEmail(ACCOUNTS.admin1.email)).toMatchObject({ is_active: true });
    expect(await authUserExists(ACCOUNTS.admin1.email)).toBe(true);
  });
});
