import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Authentication Pages', () => {
  test.describe('Login Page', () => {
    test('should load login page', async ({ page }) => {
      await page.goto('/auth/login');
      
      await expect(page.getByRole('heading', { level: 1, name: /sign in/i })).toBeVisible();
    });

    test('should have email input', async ({ page }) => {
      await page.goto('/auth/login');
      
      const emailInput = page.locator('input[type="email"]');
      await expect(emailInput).toBeVisible();
    });

    test('should have submit button', async ({ page }) => {
      await page.goto('/auth/login');
      
      const submitButton = page.locator('button[type="submit"]');
      await expect(submitButton).toBeVisible();
      await expect(submitButton).toContainText(/sign in/i);
    });

    test('should pass accessibility checks', async ({ page }) => {
      await page.goto('/auth/login');
      
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      
      expect(accessibilityScanResults.violations).toEqual([]);
    });
  });

  test.describe('Signup Page', () => {
    // Not a public signup: /auth/signup is the account-completion page for a
    // signed-in client, guarded server-side (routeAccess).
    test('should not be publicly reachable: redirects signed-out visitors to login', async ({ page }) => {
      await page.goto('/auth/signup');

      await expect(page).toHaveURL(/\/auth\/login$/);
      await expect(page.getByRole('heading', { name: /sign in/i })).toBeVisible();
    });
  });
});
