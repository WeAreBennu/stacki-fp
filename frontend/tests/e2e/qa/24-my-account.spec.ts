// Issue #196: My account (/account). Every signed-in role opens it from the
// header and edits their own names and job title; email, role and company
// (#198) are shown read-only and the API refuses them. The first-time account step
// (/auth/signup) is covered in 12-account-completion.

import { ACCOUNTS, type AccountKey } from './support/accounts';
import { profileByEmail, rest, updateProfile, type Profile } from './support/db';
import { axeViolations, expect, expectLoginRedirect, test, waitForHydration } from './support/fixtures';

// 01-auth and 14-app-shell sign dev2 out everywhere, which ends its shared
// session, so these tests sign dev2 in afresh.
const dev2 = ACCOUNTS.dev2;

test.describe('24. My account', () => {
  test.describe.configure({ mode: 'serial' });
  let original: Profile;
  test.beforeAll(async () => {
    original = await profileByEmail(dev2.email);
  });
  test.afterAll(() =>
    updateProfile(dev2.email, {
      first_name: original.first_name,
      last_name: original.last_name,
      job_title: original.job_title,
    }),
  );

  test('signed-out visitors are sent to sign in', async ({ page }) => {
    await expectLoginRedirect(page, '/account');
  });

  for (const key of ['client1', 'admin1', 'dev1'] as AccountKey[]) {
    test(`${key} reaches My account from the header with the keyboard`, async ({ as }) => {
      const page = await as(key);
      await page.goto('/');
      const link = page.getByRole('banner').getByRole('link', { name: 'My account' });
      await link.focus();
      await page.keyboard.press('Enter');
      await expect(page).toHaveURL(/\/account$/);
      await expect(page.getByRole('heading', { level: 1, name: 'My account' })).toBeVisible();
      await expect(page.getByRole('list', { name: 'Managed by QP' })).toContainText(ACCOUNTS[key].email);
    });
  }

  test('the page is labelled and passes an axe WCAG 2.1 AA scan', async ({ fresh }) => {
    const page = await fresh('dev2');
    await page.goto('/account');
    await waitForHydration(page);
    await expect(page.getByRole('textbox', { name: /first name/i })).toBeVisible();
    // The company is shown, never editable (#198).
    await expect(page.getByRole('list', { name: 'Managed by QP' })).toContainText('QP Technologies');
    await expect(page.getByRole('textbox', { name: /company/i })).toHaveCount(0);
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('saving a new job title stays on the page, announces it and writes an audit entry', async ({ fresh }) => {
    const page = await fresh('dev2');
    await page.goto('/account');
    await waitForHydration(page);
    await page.getByRole('textbox', { name: /first name/i }).fill('Dana');
    await page.getByRole('textbox', { name: /last name/i }).fill('Developer');
    await page.getByRole('textbox', { name: /job title/i }).fill(`Firmware Lead ${Date.now()}`);
    await page.getByRole('button', { name: 'Save changes' }).click();

    // Contact details has its own status line on this page.
    await expect(page.getByRole('region', { name: 'Your details' }).getByRole('status')).toHaveText('Your changes are saved.');
    await expect(page).toHaveURL(/\/account$/);
    const saved = await profileByEmail(dev2.email);
    expect(saved.job_title).toMatch(/^Firmware Lead /);
    const audits = await rest<{ new_data: { job_title: string } }[]>(
      `audit_log?resource_type=eq.profile&resource_id=eq.${saved.id}&order=created_at.desc&limit=1&select=new_data`,
    );
    expect(audits[0].new_data.job_title).toBe(saved.job_title);
  });

  test('an empty required field is marked invalid and nothing is saved', async ({ fresh }) => {
    const page = await fresh('dev2');
    await page.goto('/account');
    await waitForHydration(page);
    const first = page.getByRole('textbox', { name: /first name/i });
    await first.fill('');
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(first).toHaveAttribute('aria-invalid', 'true');
    expect((await profileByEmail(dev2.email)).first_name).toBe('Dana');
  });

  test('the API refuses an email or role change from the account fields', async ({ api }) => {
    const fields = { first_name: 'Dana', last_name: 'Developer', job_title: null };
    expect((await api('dev1', 'PUT', '/api/profile', { ...fields, email: 'x@example.com' })).status()).toBe(400);
    expect((await api('dev1', 'PUT', '/api/profile', { ...fields, role: 'admin' })).status()).toBe(400);
    expect((await api('dev1', 'PUT', '/api/profile', { ...fields, company_name: 'Elsewhere' })).status()).toBe(400);
    expect((await profileByEmail(ACCOUNTS.dev1.email)).role).toBe('developer');
  });
});
