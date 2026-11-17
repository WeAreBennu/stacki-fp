// Holds cookie writes until the caller decides whether to apply them. Used
// by /auth/confirm: a verified link writes session cookies, but they reach
// the browser only if the account may sign in.

import type { CookieWriter } from './sessionClient';

interface PendingCookie {
  name: string;
  value: string;
  options: Record<string, unknown>;
}

export interface CookieJar {
  writer: CookieWriter;
  flushTo: (target: CookieWriter) => void;
}

export function createCookieJar(): CookieJar {
  const pending: PendingCookie[] = [];
  return {
    writer: { set: (name, value, options) => void pending.push({ name, value, options }) },
    flushTo: (target) => pending.forEach(({ name, value, options }) => target.set(name, value, options)),
  };
}
