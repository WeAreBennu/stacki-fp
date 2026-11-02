import { test, expect } from '@playwright/test';

// Every signed-in page is guarded server-side (routeAccess): a signed-out
// visitor lands on the login page, never a blank page or an error.
const PROTECTED = [
  '/forms',
  '/forms/demo',
  '/forms/any-form-slug',
  '/admin',
  '/admin/submissions',
  '/admin/users',
  '/admin/audit',
  '/dev/forms',
  '/dev/forms/new',
  '/dev/forms/any-form-slug/edit',
];

test.describe('Route guards (signed out)', () => {
  test.skip(({ browserName, isMobile }) => browserName !== 'chromium' || isMobile, 'guards are browser independent');

  for (const path of PROTECTED) {
    test(`${path} redirects to login`, async ({ page }) => {
      await page.goto(path);

      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(page.getByRole('heading', { level: 1, name: /sign in/i })).toBeVisible();
    });
  }

  test('the build sheet card on the home page leads a signed-out visitor to login', async ({ page }) => {
    await page.goto('/');

    await page.locator('a[href="/forms/demo"]').click();
    await expect(page).toHaveURL(/\/auth\/login$/);
  });
});
