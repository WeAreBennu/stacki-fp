// Helpers for filling Form A (support/schemas.ts) as a client.

import { expect, type Page } from '@playwright/test';
import { waitForAccessCheck } from './fixtures';
import { formPath } from './data';

export async function openForm(page: Page, formId: string, name: string): Promise<void> {
  await page.goto(await formPath(formId));
  await waitForAccessCheck(page);
  await expect(page.getByRole('heading', { name })).toBeVisible();
}

export async function fillFormADetails(
  page: Page,
  opts: { customer: string; services?: string[]; priority?: 'Standard' | 'Rush' },
): Promise<void> {
  await page.getByLabel('Customer name').fill(opts.customer);
  await page.getByLabel('Quantity').fill('25');
  await page.getByRole('radio', { name: opts.priority ?? 'Standard' }).check();
  for (const service of opts.services ?? ['Back grinding']) {
    await page.getByRole('checkbox', { name: service }).check();
  }
}

export async function saveDraft(page: Page): Promise<void> {
  const saved = page.waitForResponse(r => r.url().endsWith('/draft') && r.request().method() === 'POST');
  await page.getByRole('button', { name: 'Save Draft' }).click();
  expect((await saved).status()).toBe(200);
}

export async function next(page: Page, title: string): Promise<void> {
  await page.getByRole('button', { name: 'Next' }).click();
  await expect(page.getByText(title, { exact: true })).toBeVisible();
}

export async function submit(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Submit' }).click();
}

export const SUCCESS = 'Form submitted successfully!';
