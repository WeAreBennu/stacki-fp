import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test.describe('Component Showcase Pages', () => {
  const showcasePages = [
    '/components/table',
    '/components/card',
    '/components/alert',
    '/components/button',
    '/components/input',
  ];

  for (const pagePath of showcasePages) {
    test(`${pagePath} should load and be accessible`, async ({ page }) => {
      await page.goto(pagePath);
      
      await expect(page.locator('h1')).toBeVisible();
      
      const accessibilityScanResults = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])
        .analyze();
      
      expect(accessibilityScanResults.violations).toEqual([]);
    });
  }

  test('table component should be interactive', async ({ page }) => {
    await page.goto('/components/table');
    
    const checkbox = page.locator('input[type="checkbox"]').first();
    await checkbox.check();
    await expect(checkbox).toBeChecked();
  });
});
