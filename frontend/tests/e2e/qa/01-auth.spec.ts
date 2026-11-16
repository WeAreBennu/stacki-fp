// Checklist section 1: Auth (#67)

import { ACCOUNTS } from './support/accounts';
import { authUserExists } from './support/db';
import { APP_URL, RUN_ID } from './support/env';
import { hasSessionCookie, passwordGrant } from './support/auth';
import { expect, expectLoginRedirect, test, waitForAccessCheck } from './support/fixtures';
import { deleteMessage, waitForMagicLink } from './support/mailhog';
import { loginWithPassword, requestMagicLink } from './support/login';

test.describe('1. Auth (#67)', () => {
  test('Password login works for dev1, admin1 (staff use password)', async ({ browser }) => {
    for (const key of ['dev1', 'admin1'] as const) {
      const ctx = await browser.newContext();
      const page = await ctx.newPage();
      await loginWithPassword(page, ACCOUNTS[key]);
      await expect(page).toHaveURL(/\/admin\/users$/);
      await waitForAccessCheck(page);
      await expect(page.getByRole('heading', { name: 'Users', exact: true })).toBeVisible();
      await ctx.close();
    }
  });

  test('A client who signs in with a password is refused: `/api/auth/me` returns 403 password_not_allowed', async () => {
    const { access_token } = await passwordGrant(ACCOUNTS.client1.email, ACCOUNTS.client1.password);
    const res = await fetch(`${APP_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${access_token}` } });
    expect(res.status).toBe(403);
    expect(await res.json()).toMatchObject({ code: 'password_not_allowed' });
  });

  test('Magic link for client1: Email link tab, request, open link from MailHog, lands on `/forms`', async ({ page }) => {
    test.slow(); // may wait out GoTrue's 60s per-address email limit
    const since = new Date(Date.now() - 5_000);
    await requestMagicLink(page, ACCOUNTS.client1.email);
    await expect(page.getByText('Check your email for a sign-in link.')).toBeVisible();

    const { id, link } = await waitForMagicLink(ACCOUNTS.client1.email, since);
    await deleteMessage(id);
    await page.goto(link);
    await expect(page).toHaveURL(/\/forms$/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: 'Build sheets', level: 1 })).toBeVisible();
  });

  test('Magic link for an email with no account (e.g. nobody@example.com) does NOT create an account, and does not say so', async ({ page }) => {
    const nobody = `nobody-${RUN_ID}@example.com`;
    await requestMagicLink(page, nobody);
    // Same answer as for a real account: no account enumeration.
    await expect(page.getByText(/Check your email for a sign-in link\./)).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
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
