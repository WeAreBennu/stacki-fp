// Checklist section 14: the app header on every page. It is rendered on the
// server from the session, so it is there on first paint with the role's
// nav, the signed-in account and Sign out.

import type { Page } from '@playwright/test';
import { ACCOUNTS } from './support/accounts';
import { axeViolations, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';

const header = (page: Page) => page.getByRole('banner');
const siteNav = (page: Page) => page.getByRole('navigation', { name: 'Site' });
const navLabels = (page: Page) => siteNav(page).getByRole('link').allInnerTexts();

// Analytics, Users, Companies and API keys are admin-only: developers do not manage accounts or keys.
const STAFF_LINKS_FOR = {
  admin1: ['Dashboard', 'Submissions', 'Analytics', 'Build sheet', 'Users', 'Companies', 'Audit log', 'API keys', 'Forms'],
  dev1: ['Dashboard', 'Submissions', 'Build sheet', 'Audit log', 'Forms'],
};

test.describe('14. App header', () => {
  test('signed out: the QP mark and a Sign in link, no site nav', async ({ page }) => {
    await page.goto('/');
    await expect(header(page).getByRole('link', { name: /Build Sheet Portal/ })).toHaveAttribute('href', '/');
    await expect(header(page).getByRole('link', { name: 'Sign in' })).toHaveAttribute('href', '/auth/login');
    await expect(siteNav(page)).toHaveCount(0);
  });

  test('the login page does not link to itself', async ({ page }) => {
    await page.goto('/auth/login');
    await expect(header(page).getByRole('link', { name: 'Sign in' })).toHaveCount(0);
  });

  test('client1 sees the build sheet and their submissions, their email and role, and the mark goes to /forms', async ({ as }) => {
    const page = await as('client1');
    await page.goto('/forms');
    expect(await navLabels(page)).toEqual(['Build sheet', 'Submissions']);
    await expect(siteNav(page).getByRole('link', { name: 'Build sheet' })).toHaveAttribute('aria-current', 'page');
    await expect(header(page).getByText(ACCOUNTS.client1.email)).toBeVisible();
    await expect(header(page).getByText('Client', { exact: true })).toBeVisible();
    await expect(header(page).getByRole('link', { name: /Build Sheet Portal/ })).toHaveAttribute('href', '/forms');
  });

  test('the build sheet keeps its nav link current', async ({ as }) => {
    const page = await as('client1');
    await page.goto('/forms/build-sheet');
    await waitForAccessCheck(page);
    await expect(siteNav(page).getByRole('link', { name: 'Build sheet' })).toHaveAttribute('aria-current', 'page');
  });

  for (const key of ['admin1', 'dev1'] as const) {
    test(`${key} gets every staff page, and each link marks itself current`, async ({ as }) => {
      const page = await as(key);
      await page.goto('/admin');
      expect(await navLabels(page)).toEqual(STAFF_LINKS_FOR[key]);
      for (const label of STAFF_LINKS_FOR[key]) {
        await siteNav(page).getByRole('link', { name: label }).click();
        await waitForAccessCheck(page);
        const current = siteNav(page).locator('[aria-current="page"]');
        await expect(current).toHaveCount(1);
        await expect(current).toHaveText(label);
      }
    });
  }

  test('Forms stays current inside the form builder', async ({ as }) => {
    const page = await as('dev1');
    await page.goto('/dev/forms/build-sheet/edit');
    await expect(siteNav(page).getByRole('link', { name: 'Forms' })).toHaveAttribute('aria-current', 'page');
  });

  test('Sign out ends the session and lands on the login page', async ({ fresh }) => {
    // dev2, like section 1: signOut() is global, so signing out an account
    // other specs share (this used client2) revokes their session mid-run.
    const page = await fresh('dev2');
    await page.goto('/admin');
    await waitForAccessCheck(page);
    // Sign out is a React island: a click before it hydrates does nothing.
    await waitForHydration(page);
    await header(page).getByRole('button', { name: 'Sign out' }).click();
    await expect(page).toHaveURL(/\/auth\/login$/);
    await page.goto('/admin');
    await expect(page).toHaveURL(/\/auth\/login$/);
  });

  test('the header passes an axe WCAG 2.1 AA scan, signed in and signed out', async ({ as, page }) => {
    await page.goto('/');
    expect(await axeViolations(page, 'header')).toEqual([]);
    const staff = await as('admin1');
    await staff.goto('/admin');
    await waitForAccessCheck(staff);
    expect(await axeViolations(staff, 'header')).toEqual([]);
  });

  test('on a phone the nav wraps under the mark and nothing scrolls sideways', async ({ as }) => {
    const page = await as('admin1');
    await page.setViewportSize({ width: 320, height: 700 });
    await page.goto('/admin');
    await waitForAccessCheck(page);
    await expect(siteNav(page).getByRole('link', { name: 'Forms' })).toBeVisible();
    await expect(header(page).getByRole('button', { name: 'Sign out' })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
  });
});
