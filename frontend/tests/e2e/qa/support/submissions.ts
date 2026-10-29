// Page helpers for /admin/submissions and its edit dialog.

import { expect, type Page } from '@playwright/test';
import { waitForAccessCheck } from './fixtures';

export async function openSubmissions(page: Page, search?: string): Promise<void> {
  await page.goto('/admin/submissions');
  await waitForAccessCheck(page);
  await expect(page.getByRole('heading', { name: 'Submissions', exact: true })).toBeVisible();
  if (search) await searchFor(page, search);
}

export async function searchFor(page: Page, text: string): Promise<void> {
  const done = page.waitForResponse(r => r.url().includes('/api/submissions?') && r.url().includes('search='));
  await page.getByPlaceholder('Search submissions...').fill(text);
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  expect((await done).status()).toBe(200);
}

// Rows are identified by the 8-character id prefix the table shows (its row checkbox is named after it too).
export const row = (page: Page, id: string) =>
  page.getByRole('row').filter({ has: page.getByRole('checkbox', { name: `Select submission ${id.slice(0, 8)}`, exact: true }) });

export const bodyRows = (page: Page) => page.locator('tbody').getByRole('row');

export async function openDialog(page: Page, id: string) {
  await row(page, id).getByRole('button', { name: 'View' }).click();
  const dialog = page.getByRole('dialog', { name: 'Submission Details' });
  await expect(dialog).toBeVisible();
  return dialog;
}
