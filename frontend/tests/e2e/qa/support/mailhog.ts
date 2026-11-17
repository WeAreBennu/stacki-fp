// Reads magic-link emails from the local MailHog inbox.

import { expect } from '@playwright/test';
import { MAILHOG_URL } from './env';

interface MailhogMessage {
  ID: string;
  Created: string;
  Content: { Headers: Record<string, string[]>; Body: string };
}

function decodeQuotedPrintable(body: string): string {
  return body
    .replace(/=\r?\n/g, '')
    .replace(/=([0-9A-F]{2})/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
}

async function messagesTo(email: string): Promise<MailhogMessage[]> {
  const url = `${MAILHOG_URL}/api/v2/search?kind=to&query=${encodeURIComponent(email)}&limit=20`;
  const res = await fetch(url);
  return ((await res.json()).items ?? []) as MailhogMessage[];
}

// Waits for an email to `email` sent after `since`, returns its first link.
export async function waitForMagicLink(email: string, since: Date): Promise<{ id: string; link: string }> {
  let found: MailhogMessage | undefined;
  await expect
    .poll(async () => {
      found = (await messagesTo(email)).find(m => new Date(m.Created) >= since);
      return !!found;
    }, { message: `magic link email to ${email}`, timeout: 20_000 })
    .toBe(true);
  const html = decodeQuotedPrintable(found!.Content.Body);
  const href = html.match(/href="([^"]+)"/)?.[1];
  if (!href) throw new Error(`no link in email to ${email}`);
  return { id: found!.ID, link: href.replace(/&amp;/g, '&') };
}

// The sign-in link in the latest email to `email` sent after `since`, parsed,
// so a spec can check where it points (origin, /auth/confirm, token_hash, type).
export async function waitForEmailLink(email: string, since: Date): Promise<{ id: string; url: URL }> {
  const { id, link } = await waitForMagicLink(email, since);
  return { id, url: new URL(link) };
}

// True if any email to `email` arrived after `since` within `ms`.
export async function receivedEmail(email: string, since: Date, ms = 5_000): Promise<boolean> {
  const deadline = Date.now() + ms;
  while (Date.now() < deadline) {
    if ((await messagesTo(email)).some(m => new Date(m.Created) >= since)) return true;
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  return false;
}

// Removes a message this suite caused, so the inbox does not fill up.
export async function deleteMessage(id: string): Promise<void> {
  await fetch(`${MAILHOG_URL}/api/v1/messages/${encodeURIComponent(id)}`, { method: 'DELETE' });
}
