// Checklist section 19: the customer submission history page (issue #13) -
// a client only ever sees their own submissions, the list and detail pages
// pass an axe WCAG 2.1 AA scan, and client A cannot reach client B's
// submissions through either the page route or the API. The PDF opens in a new
// tab, or downloads when the browser blocks that.

import { readFileSync } from 'node:fs';
import type { Page } from '@playwright/test';
import { removeForms } from './support/cleanup';
import { createForm, createSubmission, submission } from './support/data';
import { RUN_ID } from './support/env';
import { axeViolations, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { formAData, FORM_A_STEPS } from './support/schemas';

const MARK = `${RUN_ID}-history`;
const references = { client1: '', client2: '' };
let formId = '';

test.beforeAll(async () => {
  formId = await createForm(MARK, FORM_A_STEPS);
  const submit = async (email: string) =>
    (await submission(await createSubmission(formId, email, formAData(MARK)))).reference as string;
  references.client1 = await submit('client1@acme.example.com');
  references.client2 = await submit('client2@globex.example.com');
});
test.afterAll(async () => removeForms([formId]));

async function openDetail(page: Page): Promise<Page> {
  await page.goto(`/submissions/${references.client1}`);
  await waitForAccessCheck(page);
  await waitForHydration(page);
  return page;
}

test.describe('19. Customer submission history', () => {
  test('a client sees only their own submissions and the list passes an axe scan', async ({ as }) => {
    const page = await as('client1');
    await page.goto('/submissions');
    await waitForAccessCheck(page);
    await expect(page.getByRole('heading', { name: 'Submission history' })).toBeVisible();
    await expect(page.locator(`a[href="/submissions/${references.client1}"]`)).toBeVisible();
    await expect(page.locator(`a[href="/submissions/${references.client2}"]`)).toHaveCount(0);
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('client A cannot open client B\'s submission detail page', async ({ api }) => {
    const path = `/api/submissions/mine/${references.client2}`;
    expect((await api('client2', 'GET', path)).status(), 'control: the owner can open it').toBe(200);
    const response = await api('client1', 'GET', path);
    expect(response.status()).toBe(404);
  });

  test('client A cannot download client B\'s submission PDF', async ({ api }) => {
    const response = await api('client1', 'GET', `/api/submissions/mine/${references.client2}/pdf`);
    expect(response.status()).toBe(404);
  });

  test('the detail page never shows review notes or reviewer, and passes an axe scan', async ({ as }) => {
    const reference = references.client1;

    const page = await as('client1');
    await page.goto(`/submissions/${reference}`);
    await waitForAccessCheck(page);
    await expect(page.getByText(reference)).toBeVisible();
    await expect(page.getByText('Loading preview...')).toHaveCount(0);
    await expect(page.getByText(/review notes/i)).toHaveCount(0);
    await expect(page.getByText(/reviewed by/i)).toHaveCount(0);
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('Download PDF opens the PDF in a new tab', async ({ as }) => {
    const page = await openDetail(await as('client1'));
    const response = page.waitForResponse((r) => r.url().endsWith(`/api/submissions/mine/${references.client1}/pdf`));
    const popup = page.waitForEvent('popup');
    await page.getByRole('button', { name: 'Download PDF' }).click();
    const tab = await popup;
    // A browser with a PDF viewer shows the file in the tab. Without one
    // (headless Chromium, WebKit on Linux) the tab hands it over as a download.
    const shown = Promise.any([tab.waitForURL(/^blob:/), tab.waitForEvent('download'), page.waitForEvent('download')]);

    expect((await response).headers()['content-type']).toBe('application/pdf');
    await shown;
    await expect(page.getByRole('alert')).toHaveCount(0);
  });

  test('a blocked popup falls back to downloading the PDF', async ({ as }) => {
    const page = await as('client1');
    await page.addInitScript(() => { window.open = () => null; });
    await openDetail(page);
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download PDF' }).click();

    const file = await download;
    expect(file.suggestedFilename()).toMatch(/\.pdf$/);
    expect(await file.failure(), 'the file arrives whole').toBeNull();
    expect(readFileSync(await file.path()).subarray(0, 5).toString()).toBe('%PDF-');
  });
});
