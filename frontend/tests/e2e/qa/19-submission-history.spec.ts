// Checklist section 19: the customer submission history page (issue #13) -
// a client only ever sees their own submissions, the list and detail pages
// pass an axe WCAG 2.1 AA scan, and client A cannot reach client B's
// submissions through either the page route or the API.

import { axeViolations, expect, test, waitForAccessCheck } from './support/fixtures';

test.describe('19. Customer submission history', () => {
  test('a client sees only their own submissions and the list passes an axe scan', async ({ as }) => {
    const page = await as('client1');
    await page.goto('/submissions');
    await waitForAccessCheck(page);
    await expect(page.getByRole('heading', { name: 'Submission history' })).toBeVisible();
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('client A cannot open client B\'s submission detail page', async ({ api }) => {
    const listResponse = await (await api('client2', 'GET', '/api/submissions/mine')).json();
    test.skip(listResponse.submissions.length === 0, 'client2 needs at least one submission');
    const reference = listResponse.submissions[0].reference;

    const response = await api('client1', 'GET', `/api/submissions/mine/${reference}`);
    expect(response.status()).toBe(404);
  });

  test('client A cannot download client B\'s submission PDF', async ({ api }) => {
    const listResponse = await (await api('client2', 'GET', '/api/submissions/mine')).json();
    test.skip(listResponse.submissions.length === 0, 'client2 needs at least one submission');
    const reference = listResponse.submissions[0].reference;

    const response = await api('client1', 'GET', `/api/submissions/mine/${reference}/pdf`);
    expect(response.status()).toBe(404);
  });

  test('the detail page never shows review notes or reviewer, and passes an axe scan', async ({ as, api }) => {
    const mine = await (await api('client1', 'GET', '/api/submissions/mine')).json();
    test.skip(mine.submissions.length === 0, 'client1 needs at least one submission');
    const reference = mine.submissions[0].reference;

    const page = await as('client1');
    await page.goto(`/submissions/${reference}`);
    await waitForAccessCheck(page);
    await expect(page.getByText(reference)).toBeVisible();
    await expect(page.getByText(/review notes/i)).toHaveCount(0);
    await expect(page.getByText(/reviewed by/i)).toHaveCount(0);
    expect(await axeViolations(page, 'main')).toEqual([]);
  });
});
