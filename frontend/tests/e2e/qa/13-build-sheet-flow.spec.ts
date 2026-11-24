// Build sheet flow (sub-project 1): one order with a wafer prep, a standard
// build using wafer prep die and an overmold build. Covers the Services step,
// outline jumps by keyboard, removing a build, resume, submit, the admin view
// by section, and WCAG 2.1 AA scans. Needs the seeded flow and modules
// (scripts/seed-build-sheet-modules.ts). Serial: the tests share one draft.

import type { Page } from '@playwright/test';
import { emptyAnswers } from '../../../src/lib/flows/answers';
import { axeViolations, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { openDialog, openSubmissions } from './support/submissions';
import {
  clearClient, clientDraft, completeAnswers, fillSteps, flowFormId, latestModules, latestSubmission, putDraft,
} from './support/buildSheet';

test.describe.configure({ mode: 'serial' });

let formId = '';
let submissionId = '';

const outline = (page: Page) => page.getByRole('navigation', { name: 'Build sheet sections' });

async function openBuildSheet(page: Page): Promise<void> {
  await page.goto('/forms/build-sheet');
  await waitForAccessCheck(page);
  await waitForHydration(page);
  await expect(page.getByRole('heading', { name: 'QP Build Sheet', level: 1 })).toBeVisible();
}

test.beforeAll(async () => {
  formId = await flowFormId();
  await clearClient(formId);
  // Start is filled already, so the outline can jump; the client lands on Services.
  const { modules, pins } = await latestModules();
  const answers = { ...emptyAnswers(), start: fillSteps(modules['shared-start'].steps) };
  await putDraft(formId, answers, pins, { section: 'services', step: 0 });
});

test.afterAll(async () => {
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
    await page.getByRole('group', { name: 'Standard assembly builds' })
      .getByLabel('How will the die arrive?').selectOption('wafer_prep');
    await page.getByRole('group', { name: 'Overmold builds' })
      .getByLabel('How will the die arrive?').selectOption('gel_pak');

    await expect(outline(page).getByRole('heading', { name: 'Standard assembly 1' })).toBeVisible();
    await expect(outline(page).getByRole('heading', { name: 'Overmold 1' })).toBeVisible();

    // Moving on saves the draft (it also autosaves every 30 seconds). Next is
    // pressed from the bottom of the page: the new section opens at its top
    // with focus on its heading (#216).
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    await page.getByRole('button', { name: 'Next' }).click();
    const furnished = page.getByRole('heading', { name: 'Furnished materials', level: 2 });
    await expect(furnished).toBeFocused();
    await expect(furnished).toBeInViewport();
    await expect.poll(async () => (await clientDraft(formId))?.data.builds.length).toBe(2);
  });

  test('the outline jumps between sections by keyboard', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    const dieInfo = outline(page).getByRole('button', { name: /^Die info,/ });
    await expect(dieInfo).toHaveCount(2);
    await dieInfo.nth(1).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('heading', { name: 'Overmold 1: Die info' })).toBeVisible();
    // An outline jump also moves focus to the opened page's heading (#216).
    await expect(page.getByRole('heading', { name: 'Overmold 1', level: 2, exact: true })).toBeFocused();

    await outline(page).getByRole('button', { name: /^Services and builds,/ }).focus();
    await page.keyboard.press('Enter');
    await expect(page.getByRole('checkbox', { name: 'Wafer prep' })).toBeChecked();
  });

  test('removing a build with answers asks first, then the outline drops it', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await page.getByRole('button', { name: 'Add another Standard assembly build' }).click();
    await page.getByRole('group', { name: 'Standard assembly builds' })
      .getByLabel('How will the die arrive?').nth(1).selectOption('waffle_pack');
    await expect(outline(page).getByRole('heading', { name: 'Standard assembly 2' })).toBeVisible();

    // Builds keep the order they were added in: Standard 1, Overmold 1, Standard 2.
    await outline(page).getByRole('button', { name: /^Die info,/ }).nth(2).click();
    await expect(page.getByRole('heading', { name: 'Standard assembly 2: Die info' })).toBeVisible();
    await page.getByLabel('Pad opening value').fill('80');
    await outline(page).getByRole('button', { name: /^Services and builds,/ }).click();

    await page.getByRole('button', { name: 'Remove Standard assembly 2' }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('heading', { name: 'Remove Standard assembly 2?' })).toBeVisible();
    await expect(dialog).toContainText('Its answers will be deleted.');
    expect(await axeViolations(page)).toEqual([]);
    await dialog.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(outline(page).getByRole('heading', { name: 'Standard assembly 2' })).toHaveCount(0);

    await page.getByRole('button', { name: 'Next' }).click();
    await expect.poll(async () => (await clientDraft(formId))?.data.builds.length).toBe(2);
  });

  test('reload resumes on the saved section with the answers restored', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await outline(page).getByRole('button', { name: /^Furnished materials,/ }).click();
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await expect.poll(async () => (await clientDraft(formId))?.data.builds.length).toBe(2);
    await page.reload();
    await waitForAccessCheck(page);
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await expect(outline(page).getByRole('heading', { name: 'Overmold 1' })).toBeVisible();
  });

  test('Save Draft saves at once, confirms on submission history, and the sheet resumes', async ({ as }) => {
    const page = await as('client1');
    await openBuildSheet(page);
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Back', exact: true })).toHaveCount(0);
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

  test('submit lands on the section that needs attention, then submits', async ({ as }) => {
    const draft = await clientDraft(formId);
    const { modules } = await latestModules();
    const complete = completeAnswers(modules, draft!.data);
    // Everything is filled except furnished materials; the client is on the last step.
    await putDraft(formId, { ...complete, furnished: {} }, draft!.module_revisions, { section: 'ending', step: 1 });

    const page = await as('client1');
    await openBuildSheet(page);
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByText('Some sections need attention.')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Furnished materials', level: 2 })).toBeVisible();
    await expect(outline(page).getByRole('button', { name: 'Furnished materials, Needs attention' })).toBeVisible();

    await page.getByRole('radio', { name: 'No' }).check();
    await outline(page).getByRole('button', { name: /^Shipping and instructions,/ }).click();
    await page.getByRole('button', { name: 'Next' }).click();
    await page.getByRole('button', { name: 'Submit' }).click();
    await expect(page.getByText('Build sheet submitted.')).toBeVisible();

    const row = await latestSubmission(formId);
    submissionId = row.id;
    expect(Object.keys(row.module_revisions)).toHaveLength(14);
    expect(row.flow_version).toBe(1);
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
    await putDraft(formId, { ...emptyAnswers(), start: fillSteps(modules['shared-start'].steps) }, pins,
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
