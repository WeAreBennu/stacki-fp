// Checklist section 16: the admin submission list beyond what section 7
// covers - accessibility of the list and the edit dialog, the empty search
// state, and paging. Local data has fewer than 50 submissions, so the UI
// paging test stubs a three-page response; the API paging test uses a small
// limit against the real data.

import type { Page } from '@playwright/test';
import { axeViolations, expect, test } from './support/fixtures';
import { bodyRows, openSubmissions, searchFor } from './support/submissions';

const RUN = `zz-nomatch-${Date.now().toString(36)}`;

const firstRowView = (page: Page) => bodyRows(page).first().getByRole('button', { name: 'View' });

// The paging tests serve made-up rows: 120 submissions, 50 to a page.
const FAKE_TOTAL = 120;
function fakePage(pageNumber: number) {
  const count = Math.max(0, Math.min(50, FAKE_TOTAL - (pageNumber - 1) * 50));
  const submissions = Array.from({ length: count }, (_, i) => {
    const n = (pageNumber - 1) * 50 + i;
    return {
      id: `${n.toString(16).padStart(8, '0')}-0000-4000-8000-000000000000`,
      user_email: `client${n}@example.com`,
      user_role: 'client',
      status: 'submitted',
      form_data: {},
      version: 1,
      created_at: '2026-10-01T12:00:00Z',
      updated_at: '2026-10-01T12:00:00Z',
    };
  });
  return { submissions, total: FAKE_TOTAL, page: pageNumber, limit: 50, totalPages: Math.ceil(FAKE_TOTAL / 50) };
}

async function stubPaging(page: Page, requested: string[] = []) {
  await page.route('**/api/submissions?*', (route) => {
    const pageNumber = Number(new URL(route.request().url()).searchParams.get('page') ?? '1');
    requested.push(String(pageNumber));
    return route.fulfill({ json: fakePage(pageNumber) });
  });
  return requested;
}

test.describe('16. Admin submission list', () => {
  test('the list passes an axe WCAG 2.1 AA scan, with a row selected', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await bodyRows(page).first().getByRole('checkbox').check();
    await expect(page.getByText(/^1 submission selected$/)).toBeVisible();
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('the edit dialog passes an axe WCAG 2.1 AA scan', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await firstRowView(page).click();
    const dialog = page.getByRole('dialog', { name: 'Submission Details' });
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Received', { exact: true })).toBeVisible();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
  });

  test('every row checkbox and the select-all box have names', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await expect(page.getByRole('checkbox', { name: 'Select all on this page' })).toBeVisible();
    const boxes = bodyRows(page).getByRole('checkbox');
    for (const box of await boxes.all()) {
      await expect(box).toHaveAccessibleName(/^Select submission [0-9a-f]{8}$/);
    }
  });

  test('a search with no results says what was searched and Clear search and filters brings the list back', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    await expect(bodyRows(page).first()).toBeVisible();

    // A selection is dropped when the rows change, so Update Status never hits hidden rows.
    await bodyRows(page).first().getByRole('checkbox').check();
    await expect(page.getByText(/^1 submission selected$/)).toBeVisible();
    await page.getByRole('button', { name: 'approved', exact: true }).click();
    await expect(page.getByText(/submissions? selected$/)).toHaveCount(0);
    await searchFor(page, RUN);
    await expect(page.getByText('No submissions match')).toBeVisible();
    await expect(page.getByText(`Search “${RUN}” · Status: Approved`)).toBeVisible();
    await expect(page.getByText('0 matching submissions')).toBeVisible();
    await expect(bodyRows(page)).toHaveCount(0);

    await page.getByRole('button', { name: 'Clear search and filters' }).first().click();
    // Not an exact count: other specs add and remove submissions in parallel.
    await expect(bodyRows(page).first()).toBeVisible();
    await expect(page.getByRole('searchbox', { name: 'Search' })).toHaveValue('');
    await expect(page.getByRole('button', { pressed: true })).toHaveCount(0);
  });

  test('the API pages results: page 2 continues where page 1 stopped', async ({ api }) => {
    const first = await (await api('admin1', 'GET', '/api/submissions?page=1&limit=2')).json();
    const second = await (await api('admin1', 'GET', '/api/submissions?page=2&limit=2')).json();
    test.skip(first.total < 3, 'needs at least 3 submissions');

    expect(first.totalPages).toBe(Math.ceil(first.total / 2));
    expect(first.submissions).toHaveLength(2);
    expect(second.submissions.length).toBeGreaterThan(0);
    const firstIds = first.submissions.map((s: { id: string }) => s.id);
    for (const s of second.submissions) expect(firstIds).not.toContain(s.id);
  });

  test('Previous and Next walk the pages and show the range', async ({ as }) => {
    const page = await as('admin1');
    const requested = await stubPaging(page);
    await openSubmissions(page);

    const pager = page.getByRole('navigation', { name: 'Pagination' });
    await expect(pager).toContainText('Showing 1–50 of 120');
    await expect(pager.getByRole('button', { name: 'Previous' })).toBeDisabled();

    await pager.getByRole('button', { name: 'Next' }).click();
    await expect(pager).toContainText('Page 2 of 3');
    await expect(pager).toContainText('Showing 51–100 of 120');
    await pager.getByRole('button', { name: 'Next' }).click();
    await expect(pager).toContainText('Showing 101–120 of 120');
    await expect(bodyRows(page)).toHaveCount(20);
    await expect(pager.getByRole('button', { name: 'Next' })).toBeDisabled();
    await pager.getByRole('button', { name: 'Previous' }).click();
    await expect(pager).toContainText('Page 2 of 3');

    expect(requested).toEqual(['1', '2', '3', '2']);
  });

  test('changing a filter goes back to page 1', async ({ as }) => {
    const page = await as('admin1');
    await stubPaging(page);
    await openSubmissions(page);
    const pager = page.getByRole('navigation', { name: 'Pagination' });
    await pager.getByRole('button', { name: 'Next' }).click();
    await expect(pager).toContainText('Page 2 of 3');

    const refetch = page.waitForRequest((r) => r.url().includes('status=submitted'));
    await page.getByRole('button', { name: 'submitted', exact: true }).click();
    expect(new URL((await refetch).url()).searchParams.get('page')).toBe('1');
    await expect(pager).toContainText('Page 1 of 3');
  });
});
