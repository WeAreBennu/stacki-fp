// Drives the real /auth/login UI. In `password` mode it is one password form;
// in `email_link` mode an email-link tab (the default) and a staff password tab.

import { expect, type Page } from '@playwright/test';
import { waitForHydration } from './fixtures';

// Anyone in `password` mode; staff only in `email_link` mode (a client who
// signs in this way there is refused by the server).
export async function loginWithPassword(page: Page, account: { email: string; password: string }) {
  await page.goto('/auth/login');
  await waitForHydration(page);
  const staffTab = page.getByRole('tab', { name: 'Password (QP staff)' });
  if (await staffTab.count()) await staffTab.click();
  await page.getByRole('textbox', { name: 'Email' }).fill(account.email);
  await page.getByRole('textbox', { name: 'Password' }).fill(account.password);
  await page.getByRole('button', { name: 'Sign In' }).click();
}

// email_link mode only: password mode has no email-link tab.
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
