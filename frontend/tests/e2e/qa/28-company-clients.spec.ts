// Issue #199: each company's clients, managed from its page. Admins add a
// client (password mode, the suite default), link one with no company, make
// one the main contact (prefilled as a contact on new build sheets), move
// one to another company (past submissions stay under the old one) and
// remove one (who then cannot start a build sheet). Every change is in the
// audit log. The Submissions section links the list filtered by company.
// Needs the seeded QA companies and accounts (scripts/seed-qa-users.ts).

import type { Page } from '@playwright/test';
import { clearClient, flowFormId } from './support/buildSheet';
import { companyBySlug, profileByEmail, rest, updateProfile } from './support/db';
import { createSubmission } from './support/data';
import { provisionUser, removeUsers, runEmail } from './support/provision';
import { axeViolations, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';

test.describe.configure({ mode: 'serial' });

const MOVER = runEmail('co-mover');
const ADDED = runEmail('co-added');
const NO_COMPANY = 'client3@initech.example.com';
let formId = '';
let moverId = '';

test.beforeAll(async () => {
  formId = await flowFormId();
  moverId = await provisionUser({ email: MOVER, role: 'client' });
});
test.afterAll(async () => {
  await rest(`companies?slug=eq.acme-semiconductor`, { method: 'PATCH', body: JSON.stringify({ main_contact_id: null }) });
  await rest(`build_sheets?user_id=eq.${moverId}`, { method: 'DELETE' });
  await removeUsers([MOVER, ADDED]);
  await updateProfile(NO_COMPANY, { company_id: (await companyBySlug('initech-microsystems')).id });
  await clearClient(formId);
});

async function go(page: Page, path: string) {
  await page.goto(path);
  await waitForAccessCheck(page);
  await waitForHydration(page);
}

const clients = (page: Page) => page.getByRole('region', { name: 'Clients' });
const row = (page: Page, text: string) => clients(page).getByRole('row').filter({ hasText: text });
const auditFor = (userId: string) => rest<{ action: string; new_data: Record<string, unknown> }[]>(`audit_log?resource_id=eq.${userId}&order=created_at.asc`);

test.describe('28. Company clients', () => {
  test('the Clients and Submissions sections list the company users and pass an axe WCAG 2.1 AA scan', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies/acme-semiconductor');
    await expect(row(page, 'client1@acme.example.com')).toContainText('Active');
    await expect(page.getByRole('region', { name: 'Submissions' })).toBeVisible();
    expect(await axeViolations(page, 'main')).toEqual([]);
    await clients(page).getByRole('button', { name: 'Add client' }).click();
    await expect(page.getByRole('dialog', { name: 'Add client' })).toBeVisible();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
  });

  test('adds a new client already in the company, audited', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies/acme-semiconductor');
    await clients(page).getByRole('button', { name: 'Add client' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add client' });
    await dialog.getByLabel('Email').fill(ADDED);
    await dialog.getByLabel('Temporary password').fill('Temporary-Pass-123');
    await dialog.getByRole('button', { name: 'Add client' }).click();
    await expect(page.getByRole('status')).toContainText(`Added ${ADDED}`);
    await expect(row(page, ADDED)).toBeVisible();
    const added = await profileByEmail(ADDED);
    expect(added.company_id).toBe((await companyBySlug('acme-semiconductor')).id);
    expect((await auditFor(added.id)).map((entry) => entry.action)).toContain('INSERT');
  });

  test('removes a client from the company, and links them to another', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies/umbrella-photonics');
    await row(page, MOVER).getByRole('button', { name: /^Remove/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Remove from company' }).click();
    // The open dialog hides the table, so wait for the removal before looking for the row.
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(row(page, MOVER)).toHaveCount(0);
    expect((await profileByEmail(MOVER)).company_id).toBeNull();

    await go(page, '/admin/companies/acme-semiconductor');
    await clients(page).getByRole('button', { name: 'Link existing client' }).click();
    const dialog = page.getByRole('dialog', { name: 'Link existing client' });
    await dialog.getByRole('combobox', { name: 'Client' }).selectOption({ label: `Test User (${MOVER})` });
    await dialog.getByRole('button', { name: 'Link client' }).click();
    await expect(row(page, MOVER)).toBeVisible();
    expect((await auditFor(moverId)).map((entry) => entry.new_data.company_id)).toEqual([null, (await companyBySlug('acme-semiconductor')).id]);
  });

  test('the main contact is set, and fills the contact of a new build sheet', async ({ as, fresh }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies/acme-semiconductor');
    await row(page, MOVER).getByRole('button', { name: /^Make main contact/ }).click();
    await expect(row(page, MOVER)).toContainText('Main contact');
    expect((await rest<{ main_contact_id: string }[]>('companies?slug=eq.acme-semiconductor'))[0].main_contact_id).toBe(moverId);

    await clearClient(formId);
    const client = await fresh('client1');
    await go(client, '/forms/build-sheet');
    await client.getByRole('navigation', { name: 'Build sheet sections' }).getByRole('button', { name: /^Start,/ }).click();
    await expect(client.locator('input[value="Test User"]')).toHaveCount(1);
    await expect(client.locator(`input[value="${MOVER}"]`)).toHaveCount(1);
  });

  test('moving a client keeps their past submissions under the old company and clears the main contact', async ({ as }) => {
    const acme = await companyBySlug('acme-semiconductor');
    const sheet = await createSubmission(formId, MOVER, { start: {} });
    const page = await as('admin1');
    await go(page, '/admin/companies/acme-semiconductor');
    await row(page, MOVER).getByRole('button', { name: /^Move/ }).click();
    const dialog = page.getByRole('dialog');
    await dialog.getByRole('combobox', { name: /Company/ }).selectOption({ label: 'Globex Devices' });
    await dialog.getByRole('button', { name: 'Move client' }).click();
    await expect(page.getByRole('status')).toContainText('Moved Test User to Globex Devices');
    await expect(row(page, MOVER)).toHaveCount(0);
    expect((await rest<{ company_id: string }[]>(`build_sheets?id=eq.${sheet}`))[0].company_id).toBe(acme.id);
    expect((await rest<{ main_contact_id: string | null }[]>('companies?slug=eq.acme-semiconductor'))[0].main_contact_id).toBeNull();

    await page.getByRole('region', { name: 'Submissions' }).getByRole('link', { name: /View all/ }).click();
    await expect(page).toHaveURL(/\/admin\/submissions\?company=acme-semiconductor$/);
    await waitForHydration(page);
    await expect(page.getByRole('link', { name: 'Acme Semiconductor' })).toBeVisible();
  });

  test('a client without a company is told to contact QP and cannot save or send a build sheet', async ({ fresh, api }) => {
    await updateProfile(NO_COMPANY, { company_id: null });
    const page = await fresh('client3');
    await go(page, '/forms/build-sheet');
    await expect(page.getByText(/not linked to a company/)).toBeVisible();
    await expect(page.getByText(/Contact QP/)).toBeVisible();
    expect((await api('client3', 'POST', `/api/forms/${formId}/draft`, { data: {}, position: { section: 'start', step: 0 } })).status()).toBe(403);
    expect((await api('client3', 'POST', `/api/forms/${formId}/submit`, { data: {} })).status()).toBe(403);
  });

  test('only admins reach the company clients API', async ({ api }) => {
    const acme = await companyBySlug('acme-semiconductor');
    expect((await api('dev1', 'GET', `/api/companies/${acme.id}/clients`)).status()).toBe(403);
    expect((await api('client1', 'GET', `/api/companies/${acme.id}/clients`)).status()).toBe(403);
    expect((await api('dev1', 'PUT', `/api/companies/${acme.id}/clients/${moverId}`)).status()).toBe(403);
  });
});
