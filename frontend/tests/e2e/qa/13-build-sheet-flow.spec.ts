// Build sheet flow (sub-project 1): one order with a wafer prep, a standard
// build using wafer prep die and an overmold build. Covers the Services step,
// outline jumps by keyboard, removing a build, conditional fields and uploads,
// resume, a submit that fails and is retried, the admin view by section, and WCAG 2.1 AA scans. Needs the seeded flow and modules
// (scripts/seed-build-sheet-modules.ts). Serial: the tests share one draft.

import type { Locator, Page } from '@playwright/test';
import { emptyAnswers } from '../../../src/lib/flows/answers';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '../../../src/lib/flows/buildSheet';
import { userIdFor } from './support/auth';
import { removeUploads } from './support/cleanup';
import { storage } from './support/db';
import { RUN_ID } from './support/env';
import { axeViolations, buildSheetHeading, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { openDialog, openSubmissions } from './support/submissions';
import {
  clearClient, clientDraft, completeAnswers, flowFormId, latestModules, latestSubmission, putDraft, withStart,
} from './support/buildSheet';

test.describe.configure({ mode: 'serial' });

let formId = '';
let submissionId = '';
const uploads: string[] = [];
const PDF = { name: `${RUN_ID}-label.pdf`, mimeType: 'application/pdf', buffer: Buffer.from('%PDF-1.4\n%e2e\n') };

// The outline stands beside the page, or on a phone in a drawer behind the
// "Sections" button (below Tailwind's md). Opens the drawer when there is one.
const MD_WIDTH = 768;
const onPhone = (page: Page) => (page.viewportSize()?.width ?? MD_WIDTH) < MD_WIDTH;

async function showOutline(page: Page): Promise<Locator> {
  if (!onPhone(page)) return page.getByRole('navigation', { name: 'Build sheet sections' });
  const drawer = page.getByRole('navigation', { name: 'Sections', exact: true });
  if (!(await drawer.isVisible())) await page.getByRole('button', { name: 'Sections', exact: true }).click();
  await expect(drawer).toBeVisible();
  return drawer;
}

async function hideOutline(page: Page): Promise<void> {
  if (!onPhone(page)) return;
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Sections' })).toHaveCount(0);
}

// Each page of the order (a build is one page) is one outline button, named "<title>, <status>".
async function outlinePage(page: Page, title: string): Promise<Locator> {
  return (await showOutline(page)).getByRole('button', { name: new RegExp(`^${title}, `) });
}

// Jumping closes the drawer by itself.
async function jumpTo(page: Page, title: string): Promise<void> {
  await (await outlinePage(page, title)).click();
}

async function expectInOutline(page: Page, title: string, count: 0 | 1 = 1): Promise<void> {
  await expect(await outlinePage(page, title)).toHaveCount(count);
  await hideOutline(page);
}

// A jump scrolls the page under the header, which stays where it is.
async function expectOpenedAtTop(page: Page, heading: Locator): Promise<void> {
  await expect(heading).toBeFocused();
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(page.locator('#app-header')).toBeInViewport({ ratio: 1 });
  expect(await page.evaluate(() => document.documentElement.scrollTop), 'the window does not scroll').toBe(0);
}

async function openBuildSheet(page: Page): Promise<void> {
  await page.goto('/forms/build-sheet');
  await waitForAccessCheck(page);
  await waitForHydration(page);
  await expect(buildSheetHeading(page)).toBeVisible();
}

// Opens a page from the outline and waits for the draft save that follows.
async function openPage(page: Page, title: string, section: string): Promise<void> {
  await jumpTo(page, title);
  await expect.poll(async () => (await clientDraft(formId))?.flow_position.section).toBe(section);
}

test.beforeAll(async () => {
  formId = await flowFormId();
  await clearClient(formId);
  // Start is filled already, so the outline can jump; the client lands on Services.
  const { modules, pins } = await latestModules();
  await putDraft(formId, withStart(modules, emptyAnswers()), pins, { section: 'services', step: 0 });
});

test.afterAll(async () => {
  await removeUploads(uploads);
  await clearClient(formId);
});

test.describe('13. Build sheet flow', () => {
  test('client1 picks wafer prep, a standard build on wafer prep die and an overmold build', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    expect(await axeViolations(page)).toEqual([]);

    await page.getByRole('checkbox', { name: 'Wafer prep' }).click();
    await page.getByRole('checkbox', { name: 'Standard assembly' }).click();
    await page.getByRole('checkbox', { name: 'Overmold' }).click();
    const standard = page.getByRole('group', { name: 'Standard assembly builds' });
    const overmold = page.getByRole('group', { name: 'Overmold builds' });
    // Names are never filled in for the customer; Next asks for them.
    await expect(standard.getByLabel('Build name')).toHaveValue('');
    await page.getByRole('button', { name: 'Next' }).click();
    await expect(page.getByText('Enter a build name')).toHaveCount(2);
    await standard.getByLabel('Build name').fill('Standard assembly 1');
    await standard.getByLabel('How will the die arrive?').selectOption('wafer_prep');
    await overmold.getByLabel('Build name').fill('Overmold 1');
    await overmold.getByLabel('How will the die arrive?').selectOption('gel_pak');

    await expectInOutline(page, 'Standard assembly 1');
    await expectInOutline(page, 'Overmold 1');

    // Moving on saves the draft (it also autosaves every 30 seconds). Next is
    // pressed from the bottom of the page: the new section opens at its top
    // with focus on its heading (#216).
    await page.locator('#page-outlet').evaluate((outlet) => outlet.scrollTo(0, outlet.scrollHeight));
    await page.getByRole('button', { name: 'Next' }).click();
    await expectOpenedAtTop(page, page.getByRole('heading', { name: 'Furnished materials', level: 2 }));
    await expect.poll(async () => (await clientDraft(formId))?.data.builds.length).toBe(2);
  });

  test('the outline jumps between sections by keyboard', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await (await outlinePage(page, 'Overmold 1')).focus();
    await page.keyboard.press('Enter');
    // An outline jump also moves focus to the opened page's heading (#216).
    await expectOpenedAtTop(page, page.getByRole('heading', { name: 'Overmold 1', level: 2, exact: true }));

    await (await outlinePage(page, 'Services and builds')).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('checkbox', { name: 'Wafer prep' })).toBeChecked();
  });

  test('removing a build with answers asks first, then the outline drops it', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await jumpTo(page, 'Services and builds');
    await page.getByRole('button', { name: 'Add another Standard assembly build' }).click();
    const standard = page.getByRole('group', { name: 'Standard assembly builds' });
    await standard.getByLabel('Build name').nth(1).fill('Standard assembly 2');
    await standard.getByLabel('How will the die arrive?').nth(1).selectOption('waffle_pack');

    await jumpTo(page, 'Standard assembly 2');
    await expect(page.getByRole('heading', { name: 'Standard assembly 2', level: 2, exact: true })).toBeVisible();
    await page.getByLabel('Pad opening value').fill('80');
    await jumpTo(page, 'Services and builds');

    await page.getByRole('button', { name: 'Remove Standard assembly 2' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Remove Standard assembly 2?' })).toBeVisible();
    await expect(dialog).toContainText('Its answers will be deleted.');
    expect(await axeViolations(page)).toEqual([]);
    await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
    await expectInOutline(page, 'Standard assembly 2', 0);

    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(async () => (await clientDraft(formId))?.data.builds.length).toBe(2);
  });

  test('an upload shown by an answer is stored under the client and survives a reload', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await jumpTo(page, 'Shipping and instructions');
    const upload = page.locator('input[type="file"]');
    await expect(page.getByRole('radio', { name: 'Customer label' })).toBeVisible();
    await expect(upload).toHaveCount(0);
    await page.getByRole('radio', { name: 'Customer label' }).click();
    await upload.setInputFiles(PDF);
    await expect(page.getByRole('listitem').filter({ hasText: PDF.name })).toBeVisible();
    await page.getByRole('button', { name: 'Save Draft' }).click();
    await expect(page).toHaveURL(/\/submissions$/);

    const stored = (await clientDraft(formId))?.data.ending.shipping.label_file as { path: string; name: string; size: number };
    uploads.push(stored.path);
    expect(stored).toMatchObject({ name: PDF.name, size: PDF.buffer.length });
    expect(stored.path.startsWith(`${userIdFor('client1')}/${formId}/label_file/`)).toBe(true);
    expect((await storage(`object/build-sheets/${stored.path}`)).status).toBe(200);

    await openBuildSheet(page);
    await expect(page.getByRole('button', { name: `Remove ${PDF.name}` })).toBeVisible();
    await page.getByRole('radio', { name: 'Pickup' }).click();
    await expect(upload).toHaveCount(0);
  });

  test('reload resumes on the saved section with the answers restored', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await openPage(page, 'Furnished materials', 'furnished');
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await page.reload();
    await waitForAccessCheck(page);
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await expectInOutline(page, 'Overmold 1');
  });

  test('Save Draft saves at once, confirms on submission history, and the sheet resumes', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back', exact: true })).toBeVisible();
    // The page's only question until it is answered yes.
    await page.getByRole('radio', { name: 'No' }).click();
    await page.getByRole('button', { name: 'Save Draft' }).click();

    await expect(page).toHaveURL(/\/submissions$/);
    const notice = page.getByRole('status').filter({ hasText: 'Draft saved.' });
    await expect(notice).toBeFocused();
    expect(await axeViolations(page)).toEqual([]);
    expect(JSON.stringify((await clientDraft(formId))?.data.furnished)).toContain('"sending_materials":"no"');

    await notice.getByRole('link', { name: 'Continue your build sheet' }).click();
    await waitForAccessCheck(page);
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
  });

  test('submit lands on the section that needs attention, keeps the answers when the network fails, then submits', async ({ as }) => {
    const draft = await clientDraft(formId);
    const { modules } = await latestModules();
    const complete = completeAnswers(modules, draft!.data);
    // Everything is filled except furnished materials; the client is on the last step.
    await putDraft(formId, { ...complete, furnished: {} }, draft!.module_revisions, { section: 'review', step: 0 });

    const page = await as('client1');
    await openBuildSheet(page);
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(page.getByText('Some sections need attention.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await expect((await showOutline(page)).getByRole('button', { name: 'Furnished materials, Needs attention' })).toBeVisible();
    await hideOutline(page);

    await page.getByRole('radio', { name: 'No' }).check();
    await jumpTo(page, 'Review and submit');
    await page.route('**/api/forms/*/submit', (route) => route.abort('internetdisconnected'), { times: 1 });
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(page.getByRole('alert').filter({ hasText: 'Failed to submit the build sheet' })).toBeVisible();
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(page.getByText('Build sheet submitted.')).toBeVisible();

    const row = await latestSubmission(formId);
    submissionId = row.id;
    expect(await clientDraft(formId), 'the draft is cleared by the submit').toBeUndefined();
    expect(Object.keys(row.module_revisions).sort()).toEqual(moduleSlugsOf(BUILD_SHEET_FLOW).sort());
    expect(row.flow_version).toBe(BUILD_SHEET_FLOW.version);
    expect(row.form_data.builds.map((b: { name: string }) => b.name)).toEqual(['Standard assembly 1', 'Overmold 1']);
  });

  test('admin1 sees the submission grouped by section', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    const dialog = await openDialog(page, submissionId);
    await expect(dialog.getByRole('heading', { name: 'Standard assembly 1' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Overmold 1' })).toBeVisible();
    await expect(dialog.getByRole('heading', { name: 'Services and builds' })).toBeVisible();
  });

  test('the outline drawer on a phone is accessible', async ({ as }) => {
    const { modules, pins } = await latestModules();
    await putDraft(formId, withStart(modules, emptyAnswers()), pins,
      { section: 'services', step: 0 });
    const page = await as('client1');
    await page.setViewportSize({ width: 375, height: 812 });
    await openBuildSheet(page);
    await page.getByRole('button', { name: 'Sections' }).click();
    await expect(page.getByRole('dialog', { name: 'Sections' })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(page.getByRole('button', { name: 'Sections' })).toHaveAttribute('aria-expanded', 'false');
  });
});
