// Section 23: client sign-in in `password` mode (the MVP default, no SMTP).
// An admin adds a client with a temporary password, the client is forced to
// choose their own on first sign-in, an admin reset forces it again, nobody
// can sign up, and deactivation and role changes in the UI take effect on the
// next request. Serial: each test builds on the account the first one made.

import type { Page } from '@playwright/test';
import { hasSessionCookie, passwordGrant, refreshTokenWorks, sessionRefreshWorks } from './support/auth';
import { authUserExists, profileByEmail } from './support/db';
import { ANON_KEY, SUPABASE_URL } from './support/env';
import { expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { loginWithPassword } from './support/login';
import { receivedEmail } from './support/mailhog';
import { removeUsers, runEmail } from './support/provision';

test.describe.configure({ mode: 'serial' });

const CLIENT = runEmail('pw-client');
const NOBODY = runEmail('pw-nobody');
const TEMP = 'Temp!Client#Pass1';
const CHOSEN = 'Chosen!Client#Pass2';
const RESET = 'Reset!Client#Pass3';
const CHOSEN_AGAIN = 'Again!Client#Pass4';

test.afterAll(async () => {
  await removeUsers([CLIENT]);
});

async function openUsers(page: Page) {
  await page.goto('/admin/users');
  await waitForAccessCheck(page);
  await expect(page.getByText('Loading users...')).toHaveCount(0);
}

const userRow = (page: Page, email: string) =>
  page.getByRole('row').filter({ has: page.getByText(email, { exact: true }) });

// Fills the account page's new-password step (and the details, if empty).
async function chooseNewPassword(page: Page, password: string) {
  await waitForHydration(page);
  const first = page.getByRole('textbox', { name: /first name/i });
  if (!(await first.inputValue())) {
    await first.fill('Pat');
    await page.getByRole('textbox', { name: /last name/i }).fill('Password');
  }
  await page.getByLabel(/^new password/i).fill(password);
  await page.getByLabel(/confirm new password/i).fill(password);
  await page.getByRole('button', { name: 'Save and continue' }).click();
}

const signsIn = (password: string) =>
  passwordGrant(CLIENT, password).then(
    () => true,
    () => false,
  );

test.describe('23. Password sign-in for clients (password mode)', () => {
  test('An admin adds a client with a temporary password: no email is sent', async ({ as }) => {
    const since = new Date(Date.now() - 5_000);
    const admin = await as('admin1');
    await openUsers(admin);
    await admin.getByRole('button', { name: 'Create user' }).click();
    const dialog = admin.getByRole('dialog', { name: 'Create user' });
    await dialog.getByLabel('Email').fill(CLIENT);
    await dialog.getByLabel('Role').selectOption('client');
    await dialog.getByLabel('Password').fill(TEMP);
    await dialog.getByLabel('Company name').fill('Password Optics');
    await dialog.getByRole('button', { name: 'Create User' }).click();

    await expect(admin.getByRole('status')).toHaveText(`Created ${CLIENT}`);
    expect(await profileByEmail(CLIENT)).toMatchObject({ role: 'client', must_change_password: true });
    expect(await receivedEmail(CLIENT, since)).toBe(false);
  });

  test('The client signs in, is held on /auth/signup, sets a new password and details, and lands on the build sheets, still signed in', async ({ page }) => {
    // Another session with the temporary password, e.g. someone who saw it.
    const elsewhere = await passwordGrant(CLIENT, TEMP);
    await loginWithPassword(page, { email: CLIENT, password: TEMP });
    await expect(page).toHaveURL(/\/auth\/signup$/, { timeout: 20_000 });
    // Every other page sends them back until the password is changed.
    await page.goto('/forms');
    await expect(page).toHaveURL(/\/auth\/signup$/);

    // The temporary password cannot be "chosen" again.
    await chooseNewPassword(page, TEMP);
    await expect(page.getByText('Choose a password different from the temporary one')).toBeVisible();

    await chooseNewPassword(page, CHOSEN);
    await expect(page).toHaveURL(/\/forms$/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: 'Build sheets', level: 1 })).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL(/\/forms$/);
    expect(await profileByEmail(CLIENT)).toMatchObject({ must_change_password: false, first_name: 'Pat' });

    // Their own session survived the change (not just its access token):
    // it still refreshes, and stays signed in after a reload. The other
    // session was signed out.
    expect(await sessionRefreshWorks(page.context())).toBe(true);
    await page.reload();
    await expect(page).toHaveURL(/\/forms$/);
    expect(await refreshTokenWorks(elsewhere.refresh_token)).toBe(false);
  });

  test('The temporary password no longer works; the new one does', async () => {
    expect(await signsIn(TEMP)).toBe(false);
    expect(await signsIn(CHOSEN)).toBe(true);
  });

  test('An admin resets the password: every session is signed out, and the client must choose a new one again', async ({ as, page }) => {
    const before = await passwordGrant(CLIENT, CHOSEN);
    const admin = await as('admin1');
    await openUsers(admin);
    await userRow(admin, CLIENT).getByRole('button', { name: `Reset password for ${CLIENT}` }).click();
    const dialog = admin.getByRole('dialog', { name: 'Reset password' });
    await dialog.getByLabel('Temporary password').fill(RESET);
    await dialog.getByRole('button', { name: 'Set temporary password' }).click();
    await expect(admin.getByRole('status')).toContainText(`Set a temporary password for ${CLIENT}`);
    expect(await signsIn(CHOSEN)).toBe(false);
    expect(await refreshTokenWorks(before.refresh_token)).toBe(false);

    await loginWithPassword(page, { email: CLIENT, password: RESET });
    await expect(page).toHaveURL(/\/auth\/signup$/, { timeout: 20_000 });
    await chooseNewPassword(page, CHOSEN_AGAIN);
    await expect(page).toHaveURL(/\/forms$/, { timeout: 20_000 });
    expect(await signsIn(CHOSEN_AGAIN)).toBe(true);
  });

  test('Only admins see Reset password', async ({ as }) => {
    const dev = await as('dev1');
    await openUsers(dev);
    await expect(dev.getByRole('button', { name: /^Reset password for/ })).toHaveCount(0);
  });

  test('An email nobody added cannot sign in or sign up', async ({ page }) => {
    await loginWithPassword(page, { email: NOBODY, password: CHOSEN });
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login$/);

    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: NOBODY, password: CHOSEN }),
    });
    expect(res.ok).toBe(false);
    expect((await res.json()).error_code).toBe('signup_disabled');
    expect(await authUserExists(NOBODY)).toBe(false);

    await page.goto('/auth/signup');
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('A role change in the UI takes effect on the next request', async ({ as, page }) => {
    await loginWithPassword(page, { email: CLIENT, password: CHOSEN_AGAIN });
    await expect(page).toHaveURL(/\/forms$/, { timeout: 20_000 });
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/forms$/);

    const admin = await as('admin1');
    await openUsers(admin);
    await admin.getByRole('combobox', { name: `Change role for ${CLIENT}` }).selectOption('admin');
    await expect(admin.getByRole('status')).toHaveText(`${CLIENT} is now admin`);

    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/admin\/users$/);

    await admin.getByRole('combobox', { name: `Change role for ${CLIENT}` }).selectOption('client');
    await expect(admin.getByRole('status')).toHaveText(`${CLIENT} is now client`);
    await page.goto('/admin/users');
    await expect(page).toHaveURL(/\/forms$/);
  });

  test('A deactivated user is refused on the next request and at sign-in', async ({ as, page }) => {
    await loginWithPassword(page, { email: CLIENT, password: CHOSEN_AGAIN });
    await expect(page).toHaveURL(/\/forms$/, { timeout: 20_000 });

    const admin = await as('admin1');
    await openUsers(admin);
    await userRow(admin, CLIENT).getByRole('button', { name: `Deactivate ${CLIENT}` }).click();
    await expect(userRow(admin, CLIENT)).toContainText('Inactive');

    await page.reload();
    await expect(page).toHaveURL(/\/auth\/login$/);
    await loginWithPassword(page, { email: CLIENT, password: CHOSEN_AGAIN });
    await expect(page.getByRole('alert')).toHaveText('This account is deactivated');
    await expect(page).toHaveURL(/\/auth\/login$/);
    expect(await hasSessionCookie(page.context())).toBe(false);
  });
});
