// Drives the real /auth/login UI. In `password` mode it is one password form;
// in `email_link` mode an email-link tab (the default) and a staff password tab.

import { expect, type Page } from '@playwright/test';
import { waitForHydration } from './fixtures';
import { waitForEmailLink } from './mailhog';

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

export const MAGIC_LINK_SENT = 'If that email has an account, a link is on its way.';

// Asks for a link and checks the form's answer, which is the same whether or
// not the address has an account (and whether or not GoTrue rate-limited it).
export async function requestMagicLink(page: Page, email: string) {
  await submitMagicLink(page, email);
  await expect(page.getByText(MAGIC_LINK_SENT)).toBeVisible();
}

// Asks for a link and returns the email it produced. GoTrue sends one email
// per address per 60s; the form no longer says so (it would reveal that the
// address exists), so if no email comes, wait out the window once and retry.
export async function requestMagicLinkEmail(page: Page, email: string): Promise<{ id: string; url: URL }> {
  const first = new Date(Date.now() - 1_000);
  await requestMagicLink(page, email);
  try {
    return await waitForEmailLink(email, first);
  } catch {
    await page.waitForTimeout(61_000);
    const retry = new Date(Date.now() - 1_000);
    await requestMagicLink(page, email);
    return waitForEmailLink(email, retry);
  }
}
