import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Not found page', () => {
  test('an unknown address answers 404 with the not-found page', async ({ page }) => {
    const res = await page.goto('/no-such-page');

    expect(res?.status()).toBe(404);
    await expect(page.getByRole('heading', { level: 1, name: /does not exist/i })).toBeVisible();
  });

  test('a signed-out visitor is offered sign in', async ({ page }) => {
    await page.goto('/no-such-page');

    await expect(page.getByRole('link', { name: 'Go to sign in' })).toHaveAttribute('href', '/auth/login');
  });

  test('should pass accessibility checks', async ({ page }) => {
    await page.goto('/no-such-page');

    const accessibilityScanResults = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
      .analyze();

    expect(accessibilityScanResults.violations).toEqual([]);
  });
});
