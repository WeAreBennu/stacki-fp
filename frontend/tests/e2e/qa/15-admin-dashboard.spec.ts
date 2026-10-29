// Checklist section 15: the admin dashboard. Its numbers must match the
// database (the submissions count used to be hard-coded to 0), each queue
// count must open the matching filtered list, and health must read in words.
// Other specs add submissions in parallel, so counts are compared with
// toPass: reload until the page and the database agree.

import type { Page } from '@playwright/test';
import { rest } from './support/db';
import { axeViolations, expect, test } from './support/fixtures';

const STATUSES = [
  ['submitted', 'Submitted'],
  ['under_review', 'Under review'],
  ['approved', 'Approved'],
  ['rejected', 'Rejected'],
  ['draft', 'Draft'],
] as const;

const queue = (page: Page) => page.getByRole('region', { name: 'Submission queue' });
const totals = (page: Page) => page.getByRole('region', { name: 'Totals' });

async function openDashboard(page: Page) {
  await page.goto('/admin');
  await expect(queue(page)).toBeVisible({ timeout: 20_000 });
}

async function dbCounts() {
  const sheets = await rest<{ status: string }[]>('build_sheets?select=status');
  const profiles = await rest<{ is_active: boolean }[]>('profiles?select=is_active');
  const byStatus = Object.fromEntries(STATUSES.map(([s]) => [s, sheets.filter((r) => r.status === s).length]));
  return { total: sheets.length, byStatus, users: profiles.length, active: profiles.filter((p) => p.is_active).length };
}

const totalValue = (page: Page, label: string) =>
  totals(page).locator('div').filter({ has: page.getByText(label, { exact: true }) }).locator('dd');

test.describe('15. Admin dashboard', () => {
  test('the queue and totals match the database, including submissions (was always 0)', async ({ as }) => {
    const page = await as('admin1');
    await expect(async () => {
      await openDashboard(page);
      const db = await dbCounts();
      for (const [status, label] of STATUSES) {
        await expect(queue(page).getByRole('link', { name: new RegExp(`^${db.byStatus[status]} ${label}`) })).toBeVisible({ timeout: 1_000 });
      }
      await expect(totalValue(page, 'Submissions')).toHaveText(String(db.total), { timeout: 1_000 });
      await expect(totalValue(page, 'User accounts')).toHaveText(String(db.users), { timeout: 1_000 });
      await expect(totalValue(page, 'Active accounts')).toHaveText(String(db.active), { timeout: 1_000 });
    }).toPass({ timeout: 30_000 });
    expect((await dbCounts()).total).toBeGreaterThan(0);
  });

  for (const [status, label] of STATUSES) {
    test(`the ${label} count opens the submission list filtered to ${label}`, async ({ as }) => {
      const page = await as('admin1');
      await openDashboard(page);
      await queue(page).getByRole('link', { name: new RegExp(` ${label}`) }).click();

      await expect(page).toHaveURL(new RegExp(`/admin/submissions\\?status=${status}$`));
      const chip = page.getByRole('button', { name: label.toLowerCase(), exact: true });
      await expect(chip).toHaveAttribute('aria-pressed', 'true');
      await expect(page.getByRole('button', { pressed: true })).toHaveCount(1);
    });
  }

  test('latest submissions are the five newest, newest first', async ({ as }) => {
    const page = await as('admin1');
    await expect(async () => {
      await openDashboard(page);
      const newest = await rest<{ id: string }[]>('build_sheets?select=id&order=created_at.desc&limit=5');
      const shown = await page.getByRole('region', { name: 'Latest submissions' })
        .locator('tbody tr td:first-child').allInnerTexts();
      expect(shown).toEqual(newest.map((r) => r.id.slice(0, 8)));
    }).toPass({ timeout: 30_000 });
  });

  test('a failing health check reads "System unhealthy" and the rest still loads', async ({ as }) => {
    const page = await as('admin1');
    await page.route('**/api/health', (route) =>
      route.fulfill({ status: 503, contentType: 'application/json', body: JSON.stringify({ status: 'unhealthy' }) }));
    await openDashboard(page);
    await expect(page.getByText('System unhealthy')).toBeVisible();
    await expect(totals(page)).toBeVisible();
  });

  test('a failed load shows an error, and Try again recovers', async ({ as }) => {
    const page = await as('admin1');
    let fail = true;
    await page.route('**/api/users', (route) => (fail ? route.fulfill({ status: 500, body: '{}' }) : route.fallback()));
    await page.goto('/admin');
    await expect(page.getByRole('alert')).toContainText('Failed to load users', { timeout: 20_000 });
    fail = false;
    await page.getByRole('button', { name: 'Try again' }).click();
    await expect(queue(page)).toBeVisible();
  });

  test('the dashboard passes an axe WCAG 2.1 AA scan', async ({ as }) => {
    const page = await as('admin1');
    await openDashboard(page);
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('developers see the same dashboard', async ({ as }) => {
    const page = await as('dev1');
    await openDashboard(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Dashboard' })).toBeVisible();
  });
});
