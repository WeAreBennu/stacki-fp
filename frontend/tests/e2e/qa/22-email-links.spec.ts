// Section 22: client sign-in in `email_link` mode. Email sign-in links land on
// /auth/confirm (token_hash), invites and magic links work in any browser, and
// accounts only come from an admin. Reads the real emails from MailHog. Needs
// the local stack restarted with the current docker-compose.yml (signups off,
// templates from mail-templates).
//
// Switches public.auth_settings to email_link in beforeAll and back to
// password in afterAll. It runs in its own Playwright project (qa-email-link)
// after every other QA spec has finished, so it never races them. Serial:
// later tests reuse the accounts and links the earlier ones made.

import type { Browser, Page } from '@playwright/test';
import { hasSessionCookie, magicLinkSession, passwordGrant, storageStateFor } from './support/auth';
import { ACCOUNTS } from './support/accounts';
import { setClientSignInMode } from './support/mode';
import { authUserExists, companyBySlug, profileByEmail, updateProfile } from './support/db';
import { ANON_KEY, APP_URL, SUPABASE_URL } from './support/env';
import { expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { MAGIC_LINK_SENT, loginWithPassword, requestMagicLink, requestMagicLinkEmail } from './support/login';
import { deleteMessage, receivedEmail, waitForEmailLink } from './support/mailhog';
import { provisionUser, removeUsers, runEmail } from './support/provision';

test.describe.configure({ mode: 'serial' });

const INVITED = runEmail('invited');
const LINK_CLIENT = runEmail('link-client');
const DEACTIVATED = runEmail('deactivated');
const DEACTIVATED_LINK = runEmail('deactivated-link');
const PROMOTED = runEmail('promoted');
const STAFF = runEmail('staff');
const NOBODY = runEmail('nobody');
const STAFF_PASSWORD = 'Str0ng!Staff#Pass';

const LINK_INVALID_NOTICE = /invalid, expired or already used/;

let reusedLink: URL;

test.beforeAll(async () => {
  test.setTimeout(90_000); // waits for the app's mode cache to expire
  await setClientSignInMode('email_link');
  await provisionUser({ email: LINK_CLIENT, role: 'client' });
  await provisionUser({ email: PROMOTED, role: 'client' });
});

test.afterAll(async () => {
  test.setTimeout(90_000);
  await removeUsers([INVITED, LINK_CLIENT, DEACTIVATED, DEACTIVATED_LINK, PROMOTED, STAFF]);
  await setClientSignInMode('password');
});

// A link must point at the canonical site's /auth/confirm with a hashed token.
function expectConfirmLink(url: URL, type: string) {
  expect(url.origin).toBe(new URL(APP_URL).origin);
  expect(url.pathname).toBe('/auth/confirm');
  expect(url.searchParams.get('token_hash')).toMatch(/^[A-Za-z0-9_-]+$/);
  expect(url.searchParams.get('type')).toBe(type);
}

// Opens a link in a brand-new browser context (nothing from the browser that
// asked for the link, no PKCE verifier or cookies, is there), then clicks
// "Continue signing in": opening the link alone signs nobody in.
async function openInFreshBrowser(browser: Browser, url: URL): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto(url.toString());
  await expect(page).toHaveURL(/\/auth\/confirm\?/);
  expect(await hasSessionCookie(ctx)).toBe(false);
  await page.getByRole('button', { name: 'Continue signing in' }).click();
  return page;
}

async function openUsers(page: Page) {
  await page.goto('/admin/users');
  await waitForAccessCheck(page);
  await expect(page.getByText('Loading users...')).toHaveCount(0);
}

const userRow = (page: Page, email: string) =>
  page.getByRole('row').filter({ has: page.getByText(email, { exact: true }) });

async function createInUi(page: Page, input: { email: string; role: 'client' | 'admin'; password?: string }) {
  await openUsers(page);
  await page.getByRole('button', { name: 'Create user' }).click();
  const dialog = page.getByRole('dialog', { name: 'Create user' });
  await dialog.getByLabel('Email').fill(input.email);
  await dialog.getByLabel('Role').selectOption(input.role);
  if (input.password) await dialog.getByLabel('Password').fill(input.password);
  // A client needs a company (#198).
  if (input.role === 'client') await dialog.getByLabel(/^Company/).selectOption({ label: 'Umbrella Photonics' });
  await dialog.getByRole('button', { name: 'Create User' }).click();
  await expect(dialog).toHaveCount(0);
}

test.describe('22. Email links and admin-only accounts (email_link mode)', () => {
  test('The login page leads with the email link; the password tab is for QP staff', async ({ page }) => {
    await page.goto('/auth/login');
    await waitForHydration(page);
    await expect(page.getByRole('tab', { name: 'Email link' })).toHaveAttribute('aria-selected', 'true');
    await expect(page.getByRole('tab', { name: 'Password (QP staff)' })).toBeVisible();
  });

  test('A client who signs in with a password is refused (#186)', async () => {
    // The access token hook refuses the token itself...
    await expect(passwordGrant(ACCOUNTS.client2.email, ACCOUNTS.client2.password)).rejects.toThrow(/403|email link/i);
  });

  test('The admin create dialog offers no password for a client, only the invite', async ({ as }) => {
    const admin = await as('admin1');
    await openUsers(admin);
    await admin.getByRole('button', { name: 'Create user' }).click();
    const dialog = admin.getByRole('dialog', { name: 'Create user' });
    await dialog.getByLabel('Role').selectOption('client');
    await expect(dialog.getByLabel('Password')).toHaveCount(0);
    await expect(dialog).toContainText('invite link');
  });

  test('An admin invites a client in the UI; the invite link works in a fresh browser and leads through the account page to the build sheets', async ({ as, browser }) => {
    const since = new Date(Date.now() - 5_000);
    const admin = await as('admin1');
    await createInUi(admin, { email: INVITED, role: 'client' });
    await expect(admin.getByRole('status')).toContainText('An invite email is on its way');

    const { id, url } = await waitForEmailLink(INVITED, since);
    await deleteMessage(id);
    expectConfirmLink(url, 'invite');

    const page = await openInFreshBrowser(browser, url);
    await expect(page).toHaveURL(/\/auth\/signup$/, { timeout: 20_000 });
    expect(await hasSessionCookie(page.context())).toBe(true);
    await waitForHydration(page);
    await page.getByRole('textbox', { name: /first name/i }).fill('Ivy');
    await page.getByRole('textbox', { name: /last name/i }).fill('Invited');
    await page.getByRole('button', { name: 'Save and continue' }).click();

    await expect(page).toHaveURL(/\/forms$/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: 'Build sheets', level: 1 })).toBeVisible();
    await page.reload();
    await expect(page).toHaveURL(/\/forms$/);
    expect(await profileByEmail(INVITED)).toMatchObject({ role: 'client', first_name: 'Ivy' });
    await page.context().close();
  });

  test('A client asks for a magic link on /auth/login; it points at /auth/confirm, a plain GET does not use it, and it works in a fresh browser', async ({ page, browser }) => {
    test.slow(); // may wait out GoTrue's 60s per-address email limit
    const { id, url } = await requestMagicLinkEmail(page, LINK_CLIENT);
    await deleteMessage(id);
    expectConfirmLink(url, 'magiclink');
    reusedLink = url;

    // What an email scanner does: fetch the link. And a person opening it
    // without clicking Continue. Neither may use up the one-time token.
    const scanned = await fetch(url.toString(), { redirect: 'manual' });
    expect(scanned.status).toBe(200);
    expect(scanned.headers.get('set-cookie')).toBeNull();
    const looked = await browser.newContext();
    const lookedPage = await looked.newPage();
    await lookedPage.goto(url.toString());
    await expect(lookedPage.getByRole('heading', { name: 'Sign in to the QP Build Sheet Portal' })).toBeVisible();
    expect(await hasSessionCookie(looked)).toBe(false);
    await looked.close();

    // The same link still signs in afterwards.
    const signedIn = await openInFreshBrowser(browser, url);
    await expect(signedIn).toHaveURL(/\/forms$/, { timeout: 20_000 });
    await expect(signedIn.getByRole('heading', { name: 'Build sheets', level: 1 })).toBeVisible();
    await signedIn.context().close();
  });

  test('A Continue POST from another site is refused and sets no session', async () => {
    // A form on another origin posting a token to /auth/confirm: the
    // login-CSRF shape. It must not sign the browser in. (Astro's own origin
    // check may answer 403 before the app does; either way, no session.)
    const res = await fetch(new URL('/auth/confirm', APP_URL), {
      method: 'POST',
      redirect: 'manual',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' },
      body: new URLSearchParams({ token_hash: reusedLink.searchParams.get('token_hash')!, type: 'magiclink' }).toString(),
    });
    expect([302, 303, 403]).toContain(res.status);
    expect(res.headers.get('set-cookie') ?? '').not.toMatch(/sb-.+-auth-token=[^;]/);
  });

  test('A used link, and a tampered one, go to /auth/login with the invalid-link notice and no session', async ({ browser }) => {
    const reused = await openInFreshBrowser(browser, reusedLink);
    await expect(reused).toHaveURL(/\/auth\/login\?reason=link_invalid$/, { timeout: 20_000 });
    await expect(reused.getByRole('alert')).toContainText(LINK_INVALID_NOTICE);
    expect(await hasSessionCookie(reused.context())).toBe(false);
    await reused.context().close();

    const tampered = new URL(reusedLink);
    tampered.searchParams.set('token_hash', `${tampered.searchParams.get('token_hash')!.slice(0, -4)}beef`);
    const forged = await openInFreshBrowser(browser, tampered);
    await expect(forged).toHaveURL(/\/auth\/login\?reason=link_invalid$/, { timeout: 20_000 });
    await expect(forged.getByRole('alert')).toContainText(LINK_INVALID_NOTICE);
    await forged.context().close();
  });

  test('A magic link for an unknown email: same answer as for a real account, no email, no account', async ({ page }) => {
    const since = new Date(Date.now() - 5_000);
    await requestMagicLink(page, NOBODY);

    await expect(page.getByText(MAGIC_LINK_SENT)).toBeVisible();
    await expect(page.getByRole('alert')).toHaveCount(0);
    expect(await receivedEmail(NOBODY, since)).toBe(false);
    expect(await authUserExists(NOBODY)).toBe(false);
  });

  test('#192: a client has no password here: no Password section on My account, and a reset request sends no email', async ({ browser }) => {
    const ctx = await browser.newContext({ storageState: await storageStateFor(await magicLinkSession(LINK_CLIENT)) });
    const page = await ctx.newPage();
    await page.goto('/account');
    await waitForHydration(page);
    await expect(page.getByRole('heading', { level: 1, name: 'My account' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Password' })).toHaveCount(0);

    const since = new Date(Date.now() - 1_000);
    await page.goto('/auth/forgot-password');
    await waitForHydration(page);
    await page.getByLabel(/^email/i).fill(LINK_CLIENT);
    await page.getByRole('button', { name: 'Send reset link' }).click();
    await expect(page.getByText('If that email has an account, a reset link is on its way.')).toBeVisible();
    expect(await receivedEmail(LINK_CLIENT, since)).toBe(false);
    await ctx.close();
  });

  test('Public signup is refused: the API says signups are disabled, and the UI has no way to sign up', async ({ page, browser }) => {
    const res = await fetch(`${SUPABASE_URL}/auth/v1/signup`, {
      method: 'POST',
      headers: { apikey: ANON_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: NOBODY, password: 'Str0ng!Public#Pass' }),
    });
    expect(res.ok).toBe(false);
    expect((await res.json()).error_code).toBe('signup_disabled');
    expect(await authUserExists(NOBODY)).toBe(false);

    await page.goto('/auth/login');
    await expect(page.locator('a[href*="signup"]')).toHaveCount(0);
    await page.goto('/auth/signup');
    await expect(page).toHaveURL(/\/auth\/login$/);

    // A complete client (an email-link session: a password one is refused here).
    const ctx = await browser.newContext({ storageState: await storageStateFor(await magicLinkSession(ACCOUNTS.client1.email)) });
    const complete = await ctx.newPage();
    await complete.goto('/auth/signup');
    await expect(complete).toHaveURL(/\/forms$/);
    await ctx.close();
  });

  test("A deactivated user's invite link and magic link do not sign them in", async ({ api, browser, page }) => {
    test.slow(); // two emails to one address: may wait out GoTrue's 60s limit
    const inviteSince = new Date(Date.now() - 5_000);
    const company_id = (await companyBySlug('umbrella-photonics')).id;
    expect((await api('admin1', 'POST', '/api/users', { email: DEACTIVATED, role: 'client', company_id })).status()).toBe(201);
    const invite = await waitForEmailLink(DEACTIVATED, inviteSince);
    await deleteMessage(invite.id);
    await updateProfile(DEACTIVATED, { is_active: false });

    const fromInvite = await openInFreshBrowser(browser, invite.url);
    await expect(fromInvite).toHaveURL(/\/auth\/login\?reason=account_deactivated$/, { timeout: 20_000 });
    await expect(fromInvite.getByRole('alert')).toContainText('This account is deactivated');
    expect(await hasSessionCookie(fromInvite.context())).toBe(false);
    await fromInvite.context().close();

    // The refused invite left that account unconfirmed, and GoTrue sends no
    // magic link to an unconfirmed address with signups off, so the magic
    // link half uses a confirmed account that is then deactivated.
    await provisionUser({ email: DEACTIVATED_LINK, role: 'client' });
    await updateProfile(DEACTIVATED_LINK, { is_active: false });
    const magic = await requestMagicLinkEmail(page, DEACTIVATED_LINK);
    await deleteMessage(magic.id);
    const fromMagic = await openInFreshBrowser(browser, magic.url);
    await expect(fromMagic).toHaveURL(/\/auth\/login\?reason=account_deactivated$/, { timeout: 20_000 });
    expect(await hasSessionCookie(fromMagic.context())).toBe(false);
    await fromMagic.context().close();
  });

  test('An admin promotes a client to admin, then deactivates them, in the UI: each takes effect on the next request', async ({ as, browser }) => {
    const ctx = await browser.newContext({ storageState: await storageStateFor(await magicLinkSession(PROMOTED)) });
    const user = await ctx.newPage();
    await user.goto('/admin/users');
    await expect(user).toHaveURL(/\/forms$/);

    const admin = await as('admin1');
    await openUsers(admin);
    await admin.getByRole('combobox', { name: `Change role for ${PROMOTED}` }).selectOption('admin');
    await expect(admin.getByRole('status')).toHaveText(`${PROMOTED} is now admin`);

    await user.goto('/admin/users');
    await expect(user).toHaveURL(/\/admin\/users$/);

    await userRow(admin, PROMOTED).getByRole('button', { name: `Deactivate ${PROMOTED}` }).click();
    await expect(userRow(admin, PROMOTED)).toContainText('Inactive');
    await user.goto('/admin/users');
    await expect(user).toHaveURL(/\/auth\/login$/);
    await ctx.close();
  });

  test('An admin creates staff with a password: no email is sent, and that password signs them in to choose their own', async ({ as, page }) => {
    const since = new Date(Date.now() - 5_000);
    const admin = await as('admin1');
    await createInUi(admin, { email: STAFF, role: 'admin', password: STAFF_PASSWORD });
    await expect(admin.getByRole('status')).toHaveText(`Created ${STAFF}`);
    expect(await receivedEmail(STAFF, since)).toBe(false);

    await loginWithPassword(page, { email: STAFF, password: STAFF_PASSWORD });
    // An admin set this password, so they choose their own first.
    await expect(page).toHaveURL(/\/auth\/signup$/, { timeout: 20_000 });
    await expect(page.getByLabel(/^new password/i)).toBeVisible();
  });
});
