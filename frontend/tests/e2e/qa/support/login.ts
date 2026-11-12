// Drives the real /auth/login UI: the email link tab (the default, for
// clients) and the staff password tab.

import { expect, type Page } from '@playwright/test';
import { waitForHydration } from './fixtures';

// Staff only: a client who signs in this way is refused by the server.
export async function loginWithPassword(page: Page, account: { email: string; password: string }) {
  await page.goto('/auth/login');
  await waitForHydration(page);
  await page.getByRole('tab', { name: 'Password (QP staff)' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill(account.email);
  await page.getByRole('textbox', { name: 'Password' }).fill(account.password);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

async function submitMagicLink(page: Page, email: string) {
  await page.goto('/auth/login');
  await waitForHydration(page);
  await page.getByRole('tab', { name: 'Email link' }).click();
  await page.getByRole('textbox', { name: 'Email' }).fill(email);
  await page.getByRole('button', { name: 'Send Magic Link' }).click();
}

// GoTrue allows one email per address per 60s, so a rerun right after a
// previous run is told to wait. Wait out that window once, then retry.
export async function requestMagicLink(page: Page, email: string) {
  await submitMagicLink(page, email);
  const outcome = page.getByText('Check your email for a sign-in link.').or(page.getByRole('alert'));
  await expect(outcome.first()).toBeVisible();
  const wait = (await outcome.first().innerText()).match(/(\d+) seconds/)?.[1];
  if (wait) {
    await page.waitForTimeout((Number(wait) + 1) * 1000);
    await submitMagicLink(page, email);
  }
}
