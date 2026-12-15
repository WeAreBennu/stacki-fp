// Checklist section 1: Auth (#67)

import { ACCOUNTS } from './support/accounts';
import { authUserExists } from './support/db';
import { APP_URL, RUN_ID } from './support/env';
import { hasSessionCookie, passwordGrant } from './support/auth';
import { CLIENT_HOME, expect, expectLoginRedirect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { loginWithPassword } from './support/login';

test.describe('1. Auth (#67)', () => {
  test('Password login works for dev1, admin1 and client1 (password mode: one form for everyone)', async ({ browser }) => {
    for (const key of ['dev1', 'admin1', 'client1'] as const) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      const home = { client1: CLIENT_HOME, admin1: /\/admin\/users$/, dev1: /\/admin$/ }[key];
      await loginWithPassword(page, ACCOUNTS[key]);
      await expect(page).toHaveURL(home, { timeout: 20_000 });
      await waitForAccessCheck(page);
      await ctx.close();
    }
  });

  test('Password mode: the login page has no email-link tab and no staff-only label', async ({ page }) => {
    await page.goto('/auth/login');
    await waitForHydration(page);
    await expect(page.getByRole('tab')).toHaveCount(0);
    await expect(page.getByText('QP staff')).toHaveCount(0);
    await expect(page.getByRole('button', { name: 'Sign In' })).toBeVisible();
  });

  test('A client password session is accepted in password mode: `/api/auth/me` returns 200', async () => {
    const { access_token } = await passwordGrant(ACCOUNTS.client1.email, ACCOUNTS.client1.password);
    const res = await fetch(`${APP_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${access_token}` } });
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ role: 'client' });
  });

  // The email-link versions of these (client password refused, magic links,
  // unknown address) run in 22-email-links, which switches to email_link mode.

  test('An email with no account cannot sign in, and none is created', async ({ page }) => {
    const nobody = `nobody-${RUN_ID}@example.com`;
    await loginWithPassword(page, { email: nobody, password: 'Str0ng!Nobody#Pass' });
    await expect(page.getByRole('alert')).toBeVisible();
    await expect(page).toHaveURL(/\/auth\/login$/);
    expect(await authUserExists(nobody)).toBe(false);
  });

  test('Refresh mid-session stays logged in', async ({ as }) => {
    const page = await as('admin1');
    await page.goto('/admin/users');
    await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
    await page.reload();
    await waitForAccessCheck(page);
    await expect(page).toHaveURL(/\/admin\/users$/);
    await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  });

  test('Sign out clears the session; revisiting `/admin` then redirects to `/auth/login`', async ({ fresh }) => {
    // dev2 with its own session: signOut() is global, so never use a shared one.
    const page = await fresh('dev2');
    await page.goto('/admin');
    await waitForAccessCheck(page);
    // Sign out is a React island: a click before it hydrates does nothing.
    await waitForHydration(page);
    await page.getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/auth\/login$/);
    expect(await hasSessionCookie(page.context())).toBe(false);
    await expectLoginRedirect(page, '/admin');
  });

  test('Logged out: `/admin`, `/admin/users`, `/forms` redirect to login, not a blank page', async ({ page }) => {
    for (const path of ['/admin', '/admin/users', '/forms']) {
      await expectLoginRedirect(page, path);
      await expect(page.getByRole('heading', { name: 'Sign in to the portal' })).toBeVisible();
    }
  });

  test('`/auth/signup` is not a public signup: signed-out visitors are redirected to login', async ({ page }) => {
    await expectLoginRedirect(page, '/auth/signup');
    await expect(page.getByRole('heading', { name: 'Sign in to the portal' })).toBeVisible();
  });
});
