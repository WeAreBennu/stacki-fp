// Issue #198: client companies. Admins list, add, edit, deactivate and
// delete companies on /admin/companies (slug URLs, never ids). A company in
// use cannot be deleted; a deactivated one is hidden from the user pickers.
// A new build sheet starts with the company name, address and phone filled
// in; an existing draft keeps what it saved and gets the rest. Needs the seeded QA companies
// (scripts/seed-qa-users.ts) and build sheet modules.

import type { Page } from '@playwright/test';
import { emptyAnswers } from '../../../src/lib/flows/answers';
import { clearClient, flowFormId, latestModules, putDraft } from './support/buildSheet';
import { companyBySlug, rest } from './support/db';
import { RUN_ID } from './support/env';
import { axeViolations, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';

test.describe.configure({ mode: 'serial' });

const HIDDEN = `${RUN_ID} Hidden Co`;
const HIDDEN_SLUG = `${RUN_ID}-hidden-co`.toLowerCase();
let formId = '';

test.beforeAll(async () => {
  formId = await flowFormId();
  await rest('companies', { method: 'POST', body: JSON.stringify({ name: HIDDEN, slug: HIDDEN_SLUG, is_active: false }) });
});
test.afterAll(async () => {
  await rest(`companies?slug=eq.${HIDDEN_SLUG}`, { method: 'DELETE' });
  await clearClient(formId);
});

async function go(page: Page, path: string) {
  await page.goto(path);
  await waitForAccessCheck(page);
  await waitForHydration(page);
}

async function openContacts(page: Page) {
  await go(page, '/forms/build-sheet');
  await page.getByRole('navigation', { name: 'Build sheet sections' }).getByRole('button', { name: /^Start,/ }).click();
  await expect(page.getByRole('heading', { name: 'Contacts', level: 3 })).toBeVisible();
}

test.describe('27. Companies', () => {
  test('the list, a company page and the add dialog pass an axe WCAG 2.1 AA scan', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies');
    await expect(page.getByRole('heading', { level: 1, name: 'Companies' })).toBeVisible();
    expect(await axeViolations(page, 'main')).toEqual([]);
    await page.getByRole('button', { name: 'Add company' }).click();
    await expect(page.getByRole('dialog', { name: 'Add company' })).toBeVisible();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await page.keyboard.press('Escape');

    await page.getByRole('link', { name: 'Acme Semiconductor' }).click();
    await expect(page).toHaveURL(/\/admin\/companies\/acme-semiconductor$/);
    await expect(page.getByRole('region', { name: 'Details' })).toContainText('100 Wafer Way');
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('search narrows the list', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies');
    await page.getByRole('searchbox', { name: 'Search companies' }).fill('globex');
    await expect(page.getByRole('link', { name: 'Globex Devices' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Acme Semiconductor' })).toHaveCount(0);
  });

  test('a company with users cannot be deleted; the page says to deactivate it', async ({ as, api }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies/acme-semiconductor');
    await page.getByRole('button', { name: 'Delete company' }).click();
    await page.getByRole('dialog', { name: 'Delete this company?' }).getByRole('button', { name: 'Delete company' }).click();
    await expect(page.getByRole('alert')).toContainText('cannot be deleted. Deactivate it instead.');
    await expect(page.getByRole('button', { name: 'Deactivate company' })).toBeVisible();
    const acme = await companyBySlug('acme-semiconductor');
    expect((await api('admin1', 'DELETE', `/api/companies/${acme.id}`)).status()).toBe(409);
  });

  test('a deactivated company is not offered when creating a user', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/users');
    await expect(page.getByText('Loading users...')).toHaveCount(0);
    await page.getByRole('button', { name: 'Create user' }).click();
    const company = page.getByRole('dialog', { name: 'Create user' }).getByRole('combobox', { name: /^Company/ });
    await expect(company.getByRole('option', { name: 'Acme Semiconductor' })).toHaveCount(1);
    await expect(company.getByRole('option', { name: HIDDEN })).toHaveCount(0);
  });

  test('developers and clients cannot write companies', async ({ api }) => {
    expect((await api('dev1', 'POST', '/api/companies', { name: `${RUN_ID} Dev Co` })).status()).toBe(403);
    expect((await api('client1', 'POST', '/api/companies', { name: `${RUN_ID} Client Co` })).status()).toBe(403);
  });

  test('a new build sheet starts with the company name, address and phone', async ({ fresh }) => {
    await clearClient(formId);
    const page = await fresh('client1');
    await openContacts(page);
    await expect(page.getByRole('textbox', { name: 'Company', exact: true })).toHaveValue('Acme Semiconductor');
    await expect(page.getByRole('textbox', { name: 'Company address' })).toHaveValue('100 Wafer Way\nAustin, TX 78701\nUSA');
    await expect(page.getByRole('textbox', { name: 'Company phone' })).toHaveValue('+1 512 555 0100');
  });

  test('an existing draft keeps its saved header values and gets the missing ones', async ({ fresh }) => {
    const { pins } = await latestModules();
    const data = { ...emptyAnswers(), start: { contacts: { company_name: 'Acme (as typed)' } } };
    await putDraft(formId, data, pins, { section: 'start', step: 0 });
    const page = await fresh('client1');
    await openContacts(page);
    await expect(page.getByRole('textbox', { name: 'Company', exact: true })).toHaveValue('Acme (as typed)');
    await expect(page.getByRole('textbox', { name: 'Company phone' })).toHaveValue('+1 512 555 0100');
  });
});
