// Default unit of measurement: picked once in Start, it fills in the unit of
// every measurement not entered yet, except wafer diameter. Needs the seeded
// flow and modules (scripts/seed-build-sheet-modules.ts).

import type { Page } from '@playwright/test';
import { emptyAnswers } from '../../../src/lib/flows/answers';
import { addBuild, setWaferPrep } from '../../../src/lib/flows/builds';
import { clearClient, clientDraft, flowFormId, latestModules, putDraft, withStart } from './support/buildSheet';
import { buildSheetHeading, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';

let formId = '';

const unitOf = (page: Page, label: string) => page.getByRole('combobox', { name: `${label} unit`, exact: true });
const openSection = (page: Page, title: string) =>
  page.getByRole('navigation', { name: 'Build sheet sections' }).getByRole('button', { name: new RegExp(`^${title}, `) }).click();

test.beforeAll(async () => {
  formId = await flowFormId();
  await clearClient(formId);
  const { modules, pins } = await latestModules();
  const order = addBuild(setWaferPrep(emptyAnswers(), true), 'standard');
  // The outline stays locked until every build has a name and a die arrival.
  const builds = order.builds.map((build) => ({ ...build, name: 'Standard assembly 1', dieArrival: 'waffle_pack' as const }));
  const answers = withStart(modules, { ...order, builds });
  await putDraft(formId, { ...answers, start: { ...answers.start, measurements: {} } }, pins, { section: 'start', step: 0 });
});

test.afterAll(() => clearClient(formId));

test('30. a default unit fills in every measurement but wafer diameter', async ({ as }) => {
  const page = await as('client1');
  await page.goto('/forms/build-sheet');
  await waitForAccessCheck(page);
  await waitForHydration(page);
  await expect(buildSheetHeading(page)).toBeVisible();

  await page.getByRole('combobox', { name: 'Default unit of measurement' }).click();
  await page.getByRole('option', { name: 'mil', exact: true }).click();

  await openSection(page, 'Wafer prep');
  await expect(unitOf(page, 'Diameter')).toHaveText(/^Unit\b/);

  await openSection(page, 'Standard assembly 1');
  await expect(unitOf(page, 'Die length')).toHaveText(/^mil\b/);
  await page.getByRole('spinbutton', { name: 'Die length value' }).fill('5');
  await page.getByRole('button', { name: 'Save Draft' }).click();
  await expect(page).toHaveURL(/\/submissions$/);

  const saved = (await clientDraft(formId))?.data;
  expect(saved?.start.measurements).toEqual({ default_unit: 'mil' });
  expect(saved?.builds[0].modules.dieInfo.die.die_length).toEqual({ value: 5, unit: 'mil' });
});
