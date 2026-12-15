// Checklist section 12: Account completion and staying signed in
// /auth/signup is not a public signup: it is where an admin-provisioned
// client fills in their details after their first sign-in.

import { ACCOUNTS } from './support/accounts';
import { hasSessionCookie } from './support/auth';
import { profileByEmail, updateProfile } from './support/db';
import { axeViolations, CLIENT_HOME, expect, expectRedirect, test, waitForHydration } from './support/fixtures';
import { loginWithPassword } from './support/login';

const client4 = ACCOUNTS.client4;
const RESET = { first_name: null, last_name: null, job_title: null };

test.describe('12. Account completion and staying signed in', () => {
  test.describe.configure({ mode: 'serial' });
  test.beforeAll(() => updateProfile(client4.email, RESET));
  test.afterAll(() => updateProfile(client4.email, RESET));

  test('client4 first sign-in lands on the account page, and /forms waits until it is complete', async ({ page, context }) => {
    await loginWithPassword(page, client4);

    await expect(page).toHaveURL(/\/auth\/signup$/, { timeout: 20_000 });
    await expect(page.getByRole('heading', { name: 'Complete your account' })).toBeVisible();
    await expect(page.getByRole('main').getByText(client4.email)).toBeVisible();
    // The app's own browser client wrote this cookie: long-lived, Lax, path /.
    // (The email-link sign-in writes it server-side: see 22-email-links.)
    expect(await hasSessionCookie(context)).toBe(true);
    const cookie = (await context.cookies()).find(c => /^sb-.+-auth-token/.test(c.name));
    expect(cookie?.expires ?? 0).toBeGreaterThan(Date.now() / 1000 + 30 * 24 * 3600);
    expect(cookie).toMatchObject({ sameSite: 'Lax', path: '/' });

    await expectRedirect(page, '/forms', /\/auth\/signup$/);
  });

  test('The account page is labelled and passes an axe WCAG 2.1 AA scan', async ({ fresh }) => {
    const page = await fresh('client4');
    await page.goto('/auth/signup');
    await waitForHydration(page);
    await expect(page.getByRole('textbox', { name: /first name/i })).toBeVisible();
    // The admin set the company (#198): shown, not asked.
    await expect(page.getByRole('main')).toContainText('for Umbrella Photonics');
    await expect(page.getByRole('textbox', { name: /company/i })).toHaveCount(0);
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('Submitting with required fields empty shows errors and stays on the page', async ({ fresh }) => {
    const page = await fresh('client4');
    await page.goto('/auth/signup');
    await waitForHydration(page);
    await page.getByRole('button', { name: 'Save and continue' }).click();
    await expect(page.getByRole('textbox', { name: /first name/i })).toHaveAttribute('aria-invalid', 'true');
    await expect(page).toHaveURL(/\/auth\/signup$/);
  });

  test('Completing the account saves the details, lands on the build sheet, and closes the account page', async ({ fresh }) => {
    const page = await fresh('client4');
    await page.goto('/auth/signup');
    await waitForHydration(page);
    await page.getByRole('textbox', { name: /first name/i }).fill('Morgan');
    await page.getByRole('textbox', { name: /last name/i }).fill('Umbrella');
    await page.getByRole('textbox', { name: /job title/i }).fill('Process Engineer');
    await page.getByRole('button', { name: 'Save and continue' }).click();

    await expect(page).toHaveURL(CLIENT_HOME, { timeout: 20_000 });
    const saved = await profileByEmail(client4.email);
    expect(saved).toMatchObject({ first_name: 'Morgan', last_name: 'Umbrella', job_title: 'Process Engineer' });
    expect(saved.role).toBe('client');

    await expectRedirect(page, '/auth/signup', CLIENT_HOME);
  });

  test('The session cookie keeps the user signed in across browser restarts until Sign out', async ({ browser, fresh }) => {
    const page = await fresh('client4');
    await page.goto('/forms');
    await expect(page).toHaveURL(CLIENT_HOME);

    // Simulate closing and reopening the browser: a new context with only the saved cookies.
    const cookies = await page.context().cookies();
    const reopened = await browser.newContext({ storageState: { cookies, origins: [] } });
    const again = await reopened.newPage();
    await again.goto('/forms');
    await expect(again).toHaveURL(CLIENT_HOME);

    // Sign out is a React island: a click before it hydrates does nothing.
    await waitForHydration(again);
    await again.getByRole('button', { name: 'Sign out' }).click();
    await expect(again).toHaveURL(/\/auth\/login$/);
    expect(await hasSessionCookie(reopened)).toBe(false);
    await expectRedirect(again, '/forms', /\/auth\/login$/);
    await reopened.close();
  });

  test('Staff never see the account page', async ({ as }) => {
    const page = await as('admin1');
    await expectRedirect(page, '/auth/signup', /\/admin\/users$/);
  });
});
