import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Homepage', () => {
  test('should load successfully', async ({ page }) => {
    await page.goto('/');
    await expect(page).toHaveTitle(/QP/);
  });

  test('should have no accessibility violations', async ({ page }) => {
    await page.goto('/');
    
    const accessibilityScanResults = await new AxeBuilder({ page })
      .analyze();
    
    expect(accessibilityScanResults.violations).toEqual([]);
  });

  // /forms/* is signed-in only (routeAccess), so a signed-out visitor who
  // follows the build sheet link lands on the login page.
  test('should send signed-out visitors from the build sheet link to login', async ({ page }) => {
    await page.goto('/');

    const buildSheetLink = page.getByRole('link', { name: /build sheet/i });
    await expect(buildSheetLink).toBeVisible();

    await buildSheetLink.click();
    await expect(page).toHaveURL(/\/auth\/login$/);
  });
});
