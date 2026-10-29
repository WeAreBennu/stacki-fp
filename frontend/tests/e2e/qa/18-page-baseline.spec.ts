// Every signed-in page, opened by the role that owns it, meets the same
// baseline: it loads without console errors, passes an axe WCAG 2.1 AA
// scan, does not scroll sideways on a phone, and has no stacked separators
// with nothing between them (QA Map: "too many separators in general").
// Each test signs in afresh (fresh), so it never depends on a shared
// session another spec may have ended.

import type { Page } from '@playwright/test';
import type { AccountKey } from './support/accounts';
import { removeForms } from './support/cleanup';
import { createForm, formPath, grant } from './support/data';
import { RUN_ID } from './support/env';
import { axeViolations, expect, test, waitForAccessCheck } from './support/fixtures';
import { emptySeparatorBands, scrollsSideways } from './support/layout';
import { FORM_A_STEPS } from './support/schemas';

const ids = { form: '' };

test.beforeAll(async () => {
  ids.form = await createForm(`${RUN_ID} baseline`, FORM_A_STEPS);
  await grant(ids.form, 'client2@globex.example.com');
});
test.afterAll(async () => removeForms([ids.form]));

// [account, label, path]; paths that need the fixture form resolve per test.
const PAGES: [AccountKey, string, () => Promise<string>][] = [
  ['client2', '/forms', async () => '/forms'],
  ['client2', '/forms/{slug}', () => formPath(ids.form)],
  ['admin1', '/admin', async () => '/admin'],
  ['admin1', '/admin/submissions', async () => '/admin/submissions'],
  ['admin1', '/admin/users', async () => '/admin/users'],
  ['admin1', '/admin/audit', async () => '/admin/audit'],
  ['admin1', '/dev/forms', async () => '/dev/forms'],
  ['dev1', '/dev/forms', async () => '/dev/forms'],
  ['dev1', '/dev/forms/new', async () => '/dev/forms/new'],
  ['dev1', '/dev/forms/{slug}/edit', () => formPath(ids.form, true)],
];

async function open(page: Page, path: string) {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.goto(path);
  await waitForAccessCheck(page);
  await page.waitForLoadState('networkidle');
  return errors;
}

test.describe('18. Page baseline', () => {
  for (const [key, label, resolve] of PAGES) {
    const name = `${key} ${label}`;

    test(`${name}: loads without console errors`, async ({ fresh }) => {
      const page = await fresh(key);
      const path = await resolve();
      const errors = await open(page, path);
      expect(new URL(page.url()).pathname).toBe(path);
      expect(errors).toEqual([]);
    });

    test(`${name}: passes an axe WCAG 2.1 AA scan`, async ({ fresh }) => {
      const page = await fresh(key);
      await open(page, await resolve());
      expect(await axeViolations(page)).toEqual([]);
    });

    test(`${name}: does not scroll sideways at 375px`, async ({ fresh }) => {
      const page = await fresh(key);
      await page.setViewportSize({ width: 375, height: 812 });
      await open(page, await resolve());
      expect(await scrollsSideways(page)).toBe(false);
    });

    test(`${name}: [QA-MAP:separators] no stacked separators with nothing between`, async ({ fresh }) => {
      const page = await fresh(key);
      await open(page, await resolve());
      expect(await emptySeparatorBands(page.locator('body'))).toEqual([]);
    });
  }
});
