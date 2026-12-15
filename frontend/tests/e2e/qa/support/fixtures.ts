// Playwright fixtures for the QA suite.
//   as(key)      page in a context sharing that account's setup session
//   fresh(key)   page in a context with its own new session (safe to sign out)
//   api(key)     request helper that sends that account's Bearer token

import { test as base, expect, type APIResponse, type BrowserContext, type Page } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import type { AccountKey } from './accounts';
import { freshContext, sharedContext, tokenFor } from './auth';
import { APP_URL } from './env';

type Method = 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
type Api = (key: AccountKey, method: Method, path: string, data?: unknown) => Promise<APIResponse>;

interface QaFixtures {
  as: (key: AccountKey) => Promise<Page>;
  fresh: (key: AccountKey) => Promise<Page>;
  api: Api;
}

export const test = base.extend<QaFixtures>({
  as: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async key => {
      const ctx = await sharedContext(browser, key);
      contexts.push(ctx);
      return ctx.newPage();
    });
    await Promise.all(contexts.map(c => c.close()));
  },
  fresh: async ({ browser }, use) => {
    const contexts: BrowserContext[] = [];
    await use(async key => {
      const ctx = await freshContext(browser, key);
      contexts.push(ctx);
      return ctx.newPage();
    });
    await Promise.all(contexts.map(c => c.close()));
  },
  api: async ({ playwright }, use) => {
    const ctx = await playwright.request.newContext({ baseURL: APP_URL });
    await use((key, method, path, data) =>
      ctx.fetch(path, {
        method,
        headers: { Authorization: `Bearer ${tokenFor(key)}` },
        data: data === undefined ? undefined : data,
      }),
    );
    await ctx.dispose();
  },
});

export { expect };

// WCAG 2.1 A/AA scan of the current page (optionally one region).
export async function axeViolations(page: Page, include?: string) {
  let builder = new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']);
  if (include) builder = builder.include(include);
  const { violations } = await builder.analyze();
  return violations.map(
    v => `${v.id}: ${v.nodes.map(n => `${n.target.join(' ')} "${n.html.slice(0, 80)}"`).join(' | ')}`,
  );
}

// Astro removes the `ssr` attribute from an island once React hydrates it.
// Typing into server-rendered inputs before that is lost on hydration.
export async function waitForHydration(page: Page): Promise<void> {
  await expect(page.locator('astro-island[ssr]')).toHaveCount(0, { timeout: 20_000 });
}

// The access check no longer replaces the page. If a gate screen is still
// in the document, wait until it is gone before the spec continues.
export async function waitForAccessCheck(page: Page): Promise<void> {
  await expect(page.getByText('Checking access...')).toHaveCount(0, { timeout: 20_000 });
}

export async function expectLoginRedirect(page: Page, path: string): Promise<void> {
  await expectRedirect(page, path, /\/auth\/login$/);
}

// Where a client lands: /forms redirects to the one build sheet flow.
export const CLIENT_HOME = /\/forms\/build-sheet$/;

// The build sheet's own heading, shown once its answers have loaded.
export const buildSheetHeading = (page: Page) => page.getByRole('heading', { name: 'QP Build Sheet', level: 1 });

// Server-side guards (routeAccess) send a signed-in user who may not open a
// page to their own home instead: clients to the build sheet (CLIENT_HOME),
// admins to /admin/users, developers to /admin.
export async function expectRedirect(page: Page, path: string, to: RegExp): Promise<void> {
  await page.goto(path);
  await expect(page).toHaveURL(to, { timeout: 20_000 });
}
