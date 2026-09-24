// Checklist section 2: Role boundaries

import { TINY } from './support/schemas';
import { RUN_ID } from './support/env';
import { expect, expectLoginRedirect, test, waitForAccessCheck } from './support/fixtures';

const ADMIN_PAGES: [string, string][] = [
  ['/admin', 'Admin Dashboard'],
  ['/admin/submissions', 'Submissions'],
  ['/admin/users', 'User Management'],
  ['/admin/audit', 'Audit Log'],
];

test.describe('2. Role boundaries', () => {
  test('client1: `/admin`, `/admin/submissions`, `/admin/users`, `/admin/audit` are redirected/blocked', async ({ as }) => {
    const page = await as('client1');
    for (const [path] of ADMIN_PAGES) {
      await expectLoginRedirect(page, path);
    }
  });

  // Known bug (no issue number yet): /dev/forms, /dev/forms/new and
  // /dev/forms/{id}/edit have no RequireAuth guard, so they render for any
  // visitor. Remove .fail (plain test()) once they are wrapped like /admin.
  test.fail('client1: `/dev/forms` - page must be redirected/blocked (missing `RequireAuth` guard) (known bug #103)', async ({ as }) => {
    const page = await as('client1');
    await expectLoginRedirect(page, '/dev/forms');
    await expectLoginRedirect(page, '/dev/forms/new');
  });

  test('client1: `/dev/forms` - the API still refuses (create form should 403)', async ({ api }) => {
    const res = await api('client1', 'POST', '/api/forms/create', { name: `${RUN_ID} client form`, steps: TINY });
    expect(res.status()).toBe(403);
  });

  test('admin1: can open submissions, users, audit', async ({ as }) => {
    const page = await as('admin1');
    for (const [path, heading] of ADMIN_PAGES.slice(1)) {
      await page.goto(path);
      await waitForAccessCheck(page);
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
  });

  test('admin1: `/dev/forms` - admin can see it (the Assign Access button in section 4 lives on this page)', async ({ as }) => {
    const page = await as('admin1');
    await page.goto('/dev/forms');
    await expect(page.getByRole('heading', { name: 'Form Builder' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Create New Form' }).first()).toBeVisible();
  });

  test('dev1: can reach `/dev/forms` and all admin pages', async ({ as }) => {
    const page = await as('dev1');
    await page.goto('/dev/forms');
    await expect(page.getByRole('heading', { name: 'Form Builder' })).toBeVisible();
    for (const [path, heading] of ADMIN_PAGES) {
      await page.goto(path);
      await waitForAccessCheck(page);
      await expect(page).toHaveURL(new RegExp(`${path}$`));
      await expect(page.getByRole('heading', { name: heading, exact: true })).toBeVisible();
    }
  });

  test('client1 bearer token against `GET /api/submissions` returns 403', async ({ api }) => {
    const res = await api('client1', 'GET', '/api/submissions');
    expect(res.status()).toBe(403);
  });
});
