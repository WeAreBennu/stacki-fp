// Issue #192, password mode: a signed-in password user changes their own
// password on My account (/account), and someone who forgot theirs resets it
// from the sign-in page by email (read from MailHog). The email_link side (no
// Password section, no reset email for a client) is in 22-email-links.
//
// Needs the local stack restarted with the current docker-compose.yml: the
// reset email uses supabase/templates/recovery.html, whose link goes to
// /auth/confirm?token_hash=...&type=recovery.
//
// Serial: each test builds on the password the previous one set.

import type { Browser, Page } from '@playwright/test';
import { passwordGrant } from './support/auth';
import { profileByEmail, rest } from './support/db';
import { APP_URL } from './support/env';
import { axeViolations, CLIENT_HOME, expect, test, waitForHydration } from './support/fixtures';
import { loginWithPassword } from './support/login';
import { deleteMessage, receivedEmail, waitForEmailLink } from './support/mailhog';
import { provisionUser, removeUsers, runEmail } from './support/provision';

test.describe.configure({ mode: 'serial' });

const CLIENT = runEmail('change-pw');
const NOBODY = runEmail('reset-nobody');
const FIRST = 'First!Client#Pass1';
const CHANGED = 'Changed!Client#Pass2';
const RESET = 'Reset!Client#Pass3';
const RESET_SENT = 'If that email has an account, a reset link is on its way.';

test.beforeAll(async () => {
  await provisionUser({ email: CLIENT, role: 'client', password: FIRST });
});
test.afterAll(async () => {
  await removeUsers([CLIENT]);
});

const signsIn = (password: string) =>
  passwordGrant(CLIENT, password).then(
    () => true,
    () => false,
  );

async function openPasswordSection(page: Page) {
  await page.goto('/account');
  await waitForHydration(page);
  return page.getByRole('region', { name: 'Password' });
}

async function requestReset(page: Page, email: string) {
  await page.goto('/auth/login');
  await waitForHydration(page);
  await page.getByRole('link', { name: 'Forgot your password?' }).click();
  await expect(page).toHaveURL(/\/auth\/forgot-password$/);
  await waitForHydration(page);
  await page.getByLabel(/^email/i).fill(email);
  await page.getByRole('button', { name: 'Send reset link' }).click();
  await expect(page.getByText(RESET_SENT)).toBeVisible();
}

async function openLink(browser: Browser, url: URL): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto(url.toString());
  await page.getByRole('button', { name: 'Continue signing in' }).click();
  return page;
}

test.describe('25. Change and reset a password (password mode)', () => {
  test('My account has a labelled Password section that passes an axe WCAG 2.1 AA scan', async ({ page }) => {
    await loginWithPassword(page, { email: CLIENT, password: FIRST });
    await expect(page).toHaveURL(CLIENT_HOME, { timeout: 20_000 });
    const section = await openPasswordSection(page);
    await expect(section.getByLabel(/^current password/i)).toBeVisible();
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('A wrong current password is marked invalid and nothing changes', async ({ page }) => {
    await loginWithPassword(page, { email: CLIENT, password: FIRST });
    await expect(page).toHaveURL(CLIENT_HOME, { timeout: 20_000 });
    const section = await openPasswordSection(page);
    await section.getByLabel(/^current password/i).fill('Wrong!Client#Pass9');
    await section.getByLabel(/^new password/i).fill(CHANGED);
    await section.getByLabel(/^confirm new password/i).fill(CHANGED);
    await section.getByRole('button', { name: 'Change password' }).click();

    await expect(section.getByText('Your current password is not correct')).toBeVisible();
    await expect(section.getByLabel(/^current password/i)).toHaveAttribute('aria-invalid', 'true');
    expect(await signsIn(FIRST)).toBe(true);
  });

  test('The right current password changes it with the keyboard: announced, audited, old one refused', async ({ page }) => {
    await loginWithPassword(page, { email: CLIENT, password: FIRST });
    await expect(page).toHaveURL(CLIENT_HOME, { timeout: 20_000 });
    const section = await openPasswordSection(page);
    await section.getByLabel(/^current password/i).fill(FIRST);
    await section.getByLabel(/^new password/i).fill(CHANGED);
    await section.getByLabel(/^confirm new password/i).fill(CHANGED);
    await page.keyboard.press('Enter');

    await expect(section.getByRole('status')).toHaveText('Your password is changed. Your other devices are signed out.');
    await expect(page).toHaveURL(/\/account$/);
    expect(await signsIn(FIRST)).toBe(false);
    expect(await signsIn(CHANGED)).toBe(true);
    const { id } = await profileByEmail(CLIENT);
    const audits = await rest<{ new_data: Record<string, unknown> }[]>(
      `audit_log?resource_type=eq.user&resource_id=eq.${id}&order=created_at.desc&limit=1&select=new_data`,
    );
    expect(audits[0].new_data).toEqual({ password_changed: true });
  });

  test('Forgot password for an unknown email: the same answer, and no email', async ({ page }) => {
    const since = new Date(Date.now() - 1_000);
    await requestReset(page, NOBODY);
    expect(await receivedEmail(NOBODY, since)).toBe(false);
  });

  test('Forgot password: the email link leads to choosing a new password, which then signs in', async ({ page, browser }) => {
    const since = new Date(Date.now() - 1_000);
    await requestReset(page, CLIENT);
    const { id, url } = await waitForEmailLink(CLIENT, since);
    expect(url.origin).toBe(new URL(APP_URL).origin);
    expect(url.pathname).toBe('/auth/confirm');
    expect(url.searchParams.get('type')).toBe('recovery');

    const reset = await openLink(browser, url);
    await expect(reset).toHaveURL(/\/auth\/signup$/, { timeout: 20_000 });
    expect((await profileByEmail(CLIENT)).must_change_password).toBe(true);
    await waitForHydration(reset);
    await reset.getByLabel(/^new password/i).fill(RESET);
    await reset.getByLabel(/confirm new password/i).fill(RESET);
    await reset.getByRole('button', { name: 'Save and continue' }).click();
    await expect(reset).toHaveURL(CLIENT_HOME, { timeout: 20_000 });

    expect((await profileByEmail(CLIENT)).must_change_password).toBe(false);
    expect(await signsIn(CHANGED)).toBe(false);
    expect(await signsIn(RESET)).toBe(true);
    await deleteMessage(id);
  });

  test('A used reset link does not sign in again', async ({ page, browser }) => {
    test.setTimeout(150_000);
    const since = new Date(Date.now() - 1_000);
    // GoTrue sends one email per address per 60s.
    await page.waitForTimeout(61_000);
    since.setTime(Date.now() - 1_000);
    await requestReset(page, CLIENT);
    const { id, url } = await waitForEmailLink(CLIENT, since);
    // Wait for the first use to finish, or the second could win the race.
    const first = await openLink(browser, url);
    await expect(first).toHaveURL(/\/auth\/signup$/, { timeout: 20_000 });
    const again = await openLink(browser, url);
    await expect(again).toHaveURL(/\/auth\/login\?reason=link_invalid$/);
    await deleteMessage(id);
  });
});
