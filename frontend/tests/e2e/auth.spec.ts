import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Authentication Pages', () => {
  test.describe('Login Page', () => {
    test('should load login page', async ({ page }) => {
      await page.goto('/auth/login');
      
      await expect(page.locator('h1, h2')).toContainText(/sign in/i);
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
      await expect(submitButton).toContainText(/send magic link/i);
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
    test('should load signup page', async ({ page }) => {
      await page.goto('/auth/signup');
      
      await expect(page.locator('h1, h2')).toContainText(/create an account/i);
    });

    test('should have required form fields', async ({ page }) => {
      await page.goto('/auth/signup');
      
      await expect(page.locator('input[type="text"]').first()).toBeVisible();
      await expect(page.locator('input[type="email"]')).toBeVisible();
    });

    test('should pass accessibility checks', async ({ page }) => {
      await page.goto('/auth/signup');
      
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      
      expect(accessibilityScanResults.violations).toEqual([]);
    });
  });
});
