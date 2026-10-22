// Checklist section 10: User management and deactivation (#73)
// Serial, and restores dev3 / admin3 / client3 to their seeded state after.

import type { Page } from '@playwright/test';
import { ACCOUNTS, ACCOUNT_KEYS } from './support/accounts';
import { passwordGrant } from './support/auth';
import { profileByEmail, updateProfile } from './support/db';
import { APP_URL } from './support/env';
import { expect, expectLoginRedirect, expectRedirect, test, waitForAccessCheck } from './support/fixtures';
import { loginWithPassword, requestMagicLink } from './support/login';
import { deleteMessage, waitForMagicLink } from './support/mailhog';

test.describe.configure({ mode: 'serial' });

const { dev3, admin3, client3 } = ACCOUNTS;

test.afterAll(async () => {
  await updateProfile(dev3.email, { role: 'developer' });
  await updateProfile(admin3.email, { is_active: true });
  await updateProfile(client3.email, { is_active: true });
});

async function openUsers(page: Page) {
  await page.goto('/admin/users');
  await waitForAccessCheck(page);
  await expect(page.getByText('Loading users...')).toHaveCount(0);
}

const userRow = (page: Page, email: string) => page.getByRole('row').filter({ hasText: email });

async function meStatus(email: string, password: string): Promise<number> {
  const { access_token } = await passwordGrant(email, password);
  const res = await fetch(`${APP_URL}/api/auth/me`, { headers: { Authorization: `Bearer ${access_token}` } });
  return res.status;
}

test.describe('10. User management and deactivation (#73)', () => {
  test('admin1 `/admin/users` shows all 9 accounts with correct roles', async ({ as }) => {
    const page = await as('admin1');
    await openUsers(page);
    for (const key of ACCOUNT_KEYS) {
      const { email, role } = ACCOUNTS[key];
      await expect(userRow(page, email).getByRole('cell').nth(1)).toHaveText(role);
      await expect(userRow(page, email)).toContainText('Active');
    }
  });

  test('Change dev3 to client - dev3 re-logs in, loses admin pages, lands on `/forms` (#98)', async ({ api, browser }) => {
    const { id } = await profileByEmail(dev3.email);
    expect((await api('admin1', 'PATCH', `/api/users/${id}`, { role: 'client' })).status()).toBe(200);
    const ctx = await browser.newContext();
    const page = await ctx.newPage();
    await loginWithPassword(page, dev3);
    await expect(page).toHaveURL(/\/forms$/, { timeout: 20_000 });
    await expectRedirect(page, '/admin', /\/forms$/);
    await ctx.close();
  });

  test('Deactivate admin3 while admin3 is logged in elsewhere - their next API call fails and login is blocked', async ({ as, fresh }) => {
    const other = await fresh('admin3');
    await openUsers(other);
    const admin = await as('admin1');
    await openUsers(admin);
    try {
      await userRow(admin, admin3.email).getByRole('button', { name: 'Deactivate' }).click();
      await expect(userRow(admin, admin3.email)).toContainText('Inactive');

      // The server-side guard sees the deactivated profile on the next page load.
      await other.reload();
      await expect(other).toHaveURL(/\/auth\/login$/);

      // GoTrue still issues a token; the app refuses it on every request,
      // distinguishing deactivation (403) from any other auth failure (401).
      expect(await meStatus(admin3.email, admin3.password)).toBe(403);
      const bounced = other.waitForResponse(r => r.url().endsWith('/api/auth/me'));
      await loginWithPassword(other, admin3);
      expect((await bounced).status()).toBe(403);
      await expect(other.getByRole('alert')).toHaveText('This account is deactivated');
      await expect(other.getByText('Login successful')).toHaveCount(0);
      await expect(other).toHaveURL(/\/auth\/login$/);
    } finally {
      await updateProfile(admin3.email, { is_active: true });
    }
  });

  test('Deactivate client3 - magic link / login blocked', async ({ as, page }) => {
    const admin = await as('admin1');
    await openUsers(admin);
    try {
      await userRow(admin, client3.email).getByRole('button', { name: 'Deactivate' }).click();
      await expect(userRow(admin, client3.email)).toContainText('Inactive');
      expect(await meStatus(client3.email, client3.password)).toBe(403);

      test.slow(); // may wait out GoTrue's 60s per-address email limit
      const since = new Date(Date.now() - 5_000);
      await requestMagicLink(page, client3.email);
      const { id, link } = await waitForMagicLink(client3.email, since);
      await deleteMessage(id);
      await page.goto(link);
      await expect(page.getByText('Could not verify your account.')).toBeVisible();
      await expectLoginRedirect(page, '/forms');
    } finally {
      await updateProfile(client3.email, { is_active: true });
    }
  });
});
