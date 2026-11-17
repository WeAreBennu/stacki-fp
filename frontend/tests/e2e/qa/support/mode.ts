// The client sign-in mode switch (public.auth_settings.client_sign_in_mode).
// `password` is the default the whole QA suite runs in; 22-email-links flips
// it to `email_link` for its own project and restores it.
//
// The app caches the mode for up to 30 s per server instance, so after a flip
// this waits until /auth/login shows the matching layout (the email-link tab
// exists only in email_link mode).

import { expect } from '@playwright/test';
import { rest } from './db';
import { APP_URL } from './env';

export type ClientSignInMode = 'password' | 'email_link';

async function loginShowsEmailLink(): Promise<boolean> {
  const html = await (await fetch(`${APP_URL}/auth/login`)).text();
  return html.includes('Email link');
}

export async function setClientSignInMode(mode: ClientSignInMode): Promise<void> {
  await rest('auth_settings?id=eq.true', { method: 'PATCH', body: JSON.stringify({ client_sign_in_mode: mode }) });
  await expect
    .poll(loginShowsEmailLink, { message: `app picks up client_sign_in_mode=${mode}`, timeout: 45_000, intervals: [1_000] })
    .toBe(mode === 'email_link');
}
