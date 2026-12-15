// Checklist section 2: Role boundaries

import { TINY } from './support/schemas';
import { CLIENT_HOME, expect, expectRedirect, test, waitForAccessCheck } from './support/fixtures';

const ADMIN_PAGES: [string, string][] = [
  ['/admin', 'Dashboard'],
  ['/admin/submissions', 'Submissions'],
  ['/admin/users', 'Users'],
  ['/admin/audit', 'Audit log'],
];

test.describe('2. Role boundaries', () => {
  test('client1: `/admin`, `/admin/submissions`, `/admin/users`, `/admin/audit` are redirected/blocked', async ({ as }) => {
    // Server-side guard: a signed-in client is sent to their own home page.
    const page = await as('client1');
    for (const [path] of ADMIN_PAGES) {
      await expectRedirect(page, path, CLIENT_HOME);
    }
  });

  // #103: /dev pages are now guarded server-side (routeAccess).
  test('client1: `/dev/forms` - page must be redirected/blocked (#103)', async ({ as }) => {
    const page = await as('client1');
    await expectRedirect(page, '/dev/forms', CLIENT_HOME);
  });

  test('admin1 can open the `/dev/forms` list (#103)', async ({ as }) => {
    const page = await as('admin1');
    await page.goto('/dev/forms');
    await expect(page).toHaveURL(/\/dev\/forms$/);
  });

  test('client1: `/dev/forms` - the API still refuses (a module update should 403)', async ({ api }) => {
    const id = '00000000-0000-4000-8000-000000000000';
    const res = await api('client1', 'PUT', `/api/forms/${id}/update`, { name: 'Client edit', steps: TINY });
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

  test('admin1: `/dev/forms` - admin can see the build sheet and its modules', async ({ as }) => {
    const page = await as('admin1');
    await page.goto('/dev/forms');
    await expect(page.getByRole('heading', { level: 1, name: 'Forms', exact: true })).toBeVisible();
    await expect(page.getByRole('tab', { name: 'Modules' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'New form' }).or(page.getByRole('button', { name: 'New form' }))).toHaveCount(0);
  });

  test('dev1: can reach `/dev/forms` and every admin page except Users (admins manage users)', async ({ as }) => {
    const page = await as('dev1');
    await page.goto('/dev/forms');
    await expect(page.getByRole('heading', { level: 1, name: 'Forms', exact: true })).toBeVisible();
    await expectRedirect(page, '/admin/users', /\/admin$/);
    for (const [path, heading] of ADMIN_PAGES.filter(([path]) => path !== '/admin/users')) {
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
