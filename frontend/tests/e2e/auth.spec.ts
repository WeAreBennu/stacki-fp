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

  test.describe('Email link landing (/auth/confirm)', () => {
    test('a malformed link goes to sign in with the invalid-link notice', async ({ page }) => {
      for (const path of ['/auth/confirm', '/auth/confirm?token_hash=abc&type=signup', '/auth/confirm?token_hash=a%3Cb&type=magiclink']) {
        await page.goto(path);
        await expect(page).toHaveURL(/\/auth\/login\?reason=link_invalid$/);
        await expect(page.getByRole('alert')).toContainText(/invalid, expired or already used/i);
      }
    });

    test('opening a link only asks to continue; a bad token is refused after Continue', async ({ page, context }) => {
      await page.goto('/auth/confirm?token_hash=not-a-real-token&type=magiclink');
      await expect(page.getByRole('heading', { name: 'Sign in to the QP Build Sheet Portal' })).toBeVisible();
      expect((await context.cookies()).some((c) => c.name.includes('auth-token'))).toBe(false);

      await page.getByRole('button', { name: 'Continue signing in' }).click();
      await expect(page).toHaveURL(/\/auth\/login\?reason=link_invalid$/);
    });

    test('an old /auth/callback link asks for a new one', async ({ page }) => {
      await page.goto('/auth/callback?code=not-a-real-code');

      await expect(page).toHaveURL(/\/auth\/login\?reason=link_invalid$/);
      await expect(page.getByRole('alert')).toContainText(/request a new one/i);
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
