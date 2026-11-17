// Checklist section 11: Cross-cutting

import type { Page } from '@playwright/test';
import type { AccountKey } from './support/accounts';
import { builderPanel } from './support/builder';
import { removeForms } from './support/cleanup';
import { createForm, createSubmission, formPath } from './support/data';
import { RUN_ID } from './support/env';
import { expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { openForm } from './support/fill';
import { formAData, FORM_A_STEPS, TINY } from './support/schemas';
import { openDialog, openSubmissions, row } from './support/submissions';

const NAME = `${RUN_ID} cross`;
const ids = { form: '', module: '', sub: '' };

test.beforeAll(async () => {
  ids.form = await createForm(NAME, FORM_A_STEPS);
  ids.module = await createForm(`${NAME} module`, TINY, 'module');
  ids.sub = await createSubmission(ids.form, 'client1@acme.example.com', formAData(`${RUN_ID} cross`));
});
test.afterAll(async () => removeForms([ids.form, ids.module]));

async function consoleErrors(as: (k: AccountKey) => Promise<Page>, key: AccountKey, paths: string[]) {
  const errors: string[] = [];
  const page = await as(key);
  page.on('console', m => m.type() === 'error' && errors.push(`${key} ${page.url()}: ${m.text()}`));
  page.on('pageerror', e => errors.push(`${key} ${page.url()}: ${e.message}`));
  for (const path of paths) {
    await page.goto(path);
    await waitForAccessCheck(page);
    await page.waitForLoadState('networkidle');
  }
  return errors;
}

async function narrow(as: (k: AccountKey) => Promise<Page>, key: AccountKey) {
  const page = await as(key);
  await page.setViewportSize({ width: 375, height: 812 });
  return page;
}

const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);

const noWindowVerticalScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollHeight <= window.innerHeight);

test.describe('11. Cross-cutting', () => {
  test('No console errors on any page for dev1, admin1, client1', async ({ as }) => {
    const admin = ['/admin/users', '/admin/submissions', '/admin/audit'];
    const errors = [
      // /admin/users is admin-only: dev1 is redirected away from it.
      ...(await consoleErrors(as, 'dev1', ['/dev/forms', await formPath(ids.module, true), ...admin.filter((p) => p !== '/admin/users')])),
      ...(await consoleErrors(as, 'admin1', admin)),
      ...(await consoleErrors(as, 'client1', ['/forms', await formPath(ids.form)])),
    ];
    expect(errors).toEqual([]);
  });

  test('No console errors on the `/admin` dashboard for dev1, admin1 (health check) (#99)', async ({ as }) => {
    expect([...(await consoleErrors(as, 'dev1', ['/admin'])), ...(await consoleErrors(as, 'admin1', ['/admin']))]).toEqual([]);
  });

  test('Dark mode renders correctly on every page above', async () => {
    test.skip(true, 'manual: visual judgement of dark mode; there is no dark theme toggle to drive yet');
  });

  // The app header nav and page header wrap at narrow widths (issue #101),
  // and the submissions table scrolls inside its own container, so none of
  // the admin pages scroll the whole page sideways (WCAG 1.4.10 Reflow).
  const adminPages = ['/admin', '/admin/users', '/admin/submissions', '/admin/audit', '/admin/settings'];
  for (const width of [320, 375]) {
    test(`${width}px viewport: no admin page scrolls sideways (#101)`, async ({ as }) => {
      const page = await as('admin1');
      await page.setViewportSize({ width, height: 812 });
      for (const path of adminPages) {
        await page.goto(path);
        await waitForAccessCheck(page);
        expect(await noSideScroll(page), `${path} scrolls sideways at ${width}px`).toBe(true);
      }
    });
  }

  test('375px viewport: submissions table, form builder, fill-out form all usable', async ({ as }) => {
    const admin = await narrow(as, 'admin1');
    await openSubmissions(admin);
    await row(admin, ids.sub).getByRole('button', { name: 'View' }).scrollIntoViewIfNeeded();
    await openDialog(admin, ids.sub);

    const dev = await narrow(as, 'dev1');
    await dev.goto(await formPath(ids.module, true));
    await waitForHydration(dev);
    await builderPanel(dev).getByRole('button', { name: 'Add Field' }).click();
    await expect(dev.getByPlaceholder('Field Label').first()).toBeEditable();
    expect(await noSideScroll(dev), 'form builder scrolls sideways').toBe(true);

    const client = await narrow(as, 'client1');
    await openForm(client, ids.form, NAME);
    await client.getByLabel('Customer name').fill('narrow');
    await client.getByRole('checkbox', { name: 'Dicing' }).check();
    expect(await noSideScroll(client), 'fill-out form scrolls sideways').toBe(true);
    const next = client.getByRole('button', { name: 'Next' });
    await next.scrollIntoViewIfNeeded();
    await expect(next).toBeInViewport({ ratio: 1 });
    await next.click();
    await expect(client.getByText('Extras', { exact: true })).toBeVisible();
  });

  test('Sentry (if DSN configured locally) captures a server error without leaking details to the client', async () => {
    test.skip(true, 'manual: needs a Sentry DSN and a look at the Sentry dashboard');
  });

  test('Form builder: the Save Form button is not covered by the Sign out button', async ({ as }) => {
    const page = await as('dev1');
    await page.goto(await formPath(ids.module, true));
    await page.getByRole('button', { name: 'Save Form' }).click({ trial: true, timeout: 5_000 });
  });

  test('Form builder: the Sign out header does not push the page into window-level scroll', async ({ as }) => {
    const page = await as('dev1');
    await page.goto(await formPath(ids.module, true));
    await waitForHydration(page);
    expect(await noWindowVerticalScroll(page), 'form builder scrolls at the window level').toBe(true);
  });

  // #102: the fill-out progress bar is named, and "Step N of M" is a status
  // message rather than an alert.
  test('The fill-out progress bar is named and the step count is a status, not an alert (#102)', async ({ as }) => {
    const page = await as('client1');
    await page.goto(await formPath(ids.form));
    await waitForHydration(page);
    await expect(page.getByRole('progressbar', { name: 'Form progress' })).toBeVisible();
    await expect(page.getByRole('status').filter({ hasText: /^Step \d+ of \d+$/ })).toBeVisible();
    await expect(page.getByRole('alert').filter({ hasText: /Step \d+ of \d+/ })).toHaveCount(0);
  });

  // One failed fetch on /admin/submissions or /admin/audit shows an inline
  // error above the results; the filters stay usable and the next fetch clears it.
  for (const [path, api, filter] of [
    ['/admin/submissions', '**/api/submissions?*', 'approved'],
    ['/admin/audit', '**/api/audit?*', 'UPDATE'],
  ]) {
    test(`A failed list fetch on \`${path}\` recovers on the next filter change (#104)`, async ({ as }) => {
      const page = await as('admin1');
      await page.goto(path);
      await waitForAccessCheck(page);
      await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
      await page.route(api, route => route.fulfill({ status: 500, body: '{}' }), { times: 1 });
      await page.getByRole('button', { name: filter, exact: true }).click();
      await expect(page.getByRole('alert').filter({ hasText: 'Failed to fetch' })).toBeVisible();
      await expect(page.getByRole('button', { name: 'Export CSV' })).toBeVisible();
      await page.getByRole('button', { name: filter, exact: true }).click({ timeout: 10_000 });
      await expect(page.getByRole('alert').filter({ hasText: 'Failed to fetch' })).toHaveCount(0);
    });
  }
});
