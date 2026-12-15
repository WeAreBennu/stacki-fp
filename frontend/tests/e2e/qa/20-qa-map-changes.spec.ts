// QA Map canvas, "Changes" group: acceptance tests for features that are
// asked for. Those not built yet are test.fixme (skipped, but listed in the
// report): turn each back into test when its feature ships. The
// [QA-MAP:...] tag in each title says which canvas card it belongs to.
// Names, routes and button labels follow the canvas wording; adjust them
// here if the build settles on different ones.

import type { Page } from '@playwright/test';
import { flowFormId } from './support/buildSheet';
import { removeForms } from './support/cleanup';
import { createForm, createSubmission, formPath, submission } from './support/data';
import { companyOfProfile, profileByEmail, rest } from './support/db';
import { RUN_ID } from './support/env';
import { CLIENT_HOME, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';
import { formAData, FORM_A_STEPS } from './support/schemas';
import { openDialog, openSubmissions, row } from './support/submissions';
import type { FormStep } from '../../../src/lib/forms/types';

const MARK = `${RUN_ID}-changes`;
const CLIENT = 'client2@globex.example.com';
const COMPANY = `${MARK} Initech Wafer Co`;

// A select long enough that it needs a search box.
const PARTS = Array.from({ length: 30 }, (_, i) => ({ value: `part_${i + 1}`, label: `Part ${String(i + 1).padStart(2, '0')}` }));
const LONG_SELECT: FormStep[] = [
  { id: 'main', title: 'Main', fields: [
    { id: 'part', type: 'select', label: 'Part', options: PARTS },
    { id: 'code', type: 'text', label: 'Code' },
  ] },
];

const ids = { form: '', subs: '', review: '', approve: '', changes: '', flow: '' };

test.beforeAll(async () => {
  ids.form = await createForm(`${MARK} long select`, LONG_SELECT, 'module');
  ids.subs = await createForm(`${MARK} subs`, FORM_A_STEPS);
  ids.review = await createSubmission(ids.subs, CLIENT, formAData(`${MARK} review`));
  ids.approve = await createSubmission(ids.subs, CLIENT, formAData(`${MARK} approve`));
  ids.changes = await createSubmission(ids.subs, CLIENT, formAData(`${MARK} changes`));
  ids.flow = await flowFormId();
});
test.afterAll(async () => {
  await removeForms([ids.form, ids.subs]);
  const { id } = await profileByEmail(CLIENT);
  await rest(`form_drafts?form_id=eq.${ids.flow}&user_id=eq.${id}`, { method: 'DELETE' });
});

async function go(page: Page, path: string) {
  await page.goto(path);
  await waitForAccessCheck(page);
  await waitForHydration(page);
}

// Opens a company's own page from the list, ready for clicks.
async function openCompany(page: Page, name: string) {
  await go(page, '/admin/companies');
  await page.getByRole('row').filter({ hasText: name }).getByRole('link', { name }).click();
  await expect(page).toHaveURL(/\/admin\/companies\/[^/]+$/);
  await waitForHydration(page);
}

const flowCard = (page: Page) =>
  page.locator('div.rounded-lg').filter({ has: page.getByText('QP Build Sheet', { exact: true }) }).last();

test.describe('20. QA Map changes: client companies', () => {
  test.describe.configure({ mode: 'serial' });

  test('[QA-MAP:companies-crud] admins have a Companies page listing client companies with contact info', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies');
    await expect(page.getByRole('heading', { level: 1, name: 'Companies' })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /email/i })).toBeVisible();
    await expect(page.getByRole('columnheader', { name: /phone/i })).toBeVisible();
  });

  test('[QA-MAP:companies-crud] the app header links to Companies for staff', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin');
    await expect(page.getByRole('banner').getByRole('link', { name: 'Companies' })).toHaveAttribute('href', '/admin/companies');
  });

  test('[QA-MAP:companies-crud] create a company with its contact info', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/companies');
    await page.getByRole('button', { name: 'Add company' }).click();
    const dialog = page.getByRole('dialog', { name: 'Add company' });
    await dialog.getByLabel(/^Company name/i).fill(COMPANY);
    await dialog.getByLabel(/email/i).fill('orders@initech-wafer.example.com');
    await dialog.getByLabel(/phone/i).fill('555-0100');
    await dialog.getByRole('button', { name: 'Add company' }).click();
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('row').filter({ hasText: COMPANY })).toContainText('orders@initech-wafer.example.com');
  });

  test('[QA-MAP:companies-crud] edit a company, and the change survives a reload', async ({ as }) => {
    const page = await as('admin1');
    // Edited on the company's own page (/admin/companies/<slug>).
    await openCompany(page, COMPANY);
    await page.getByRole('button', { name: 'Edit details' }).click();
    const dialog = page.getByRole('dialog', { name: 'Edit company' });
    await dialog.getByLabel(/phone/i).fill('555-0199');
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await expect(dialog).toBeHidden();
    await go(page, '/admin/companies');
    await expect(page.getByRole('row').filter({ hasText: COMPANY })).toContainText('555-0199');
  });

  test('[QA-MAP:companies-crud] a company lists the client users that belong to it', async ({ as }) => {
    const page = await as('admin1');
    const company = await companyOfProfile(await profileByEmail(CLIENT));
    expect(company).toBeTruthy();
    await openCompany(page, company!.name);
    await expect(page.getByRole('main')).toContainText(CLIENT);
  });

  test('[QA-MAP:companies-crud] creating a user picks the company from the list, not free text', async ({ as }) => {
    const page = await as('admin1');
    await go(page, '/admin/users');
    await expect(page.getByText('Loading users...')).toHaveCount(0);
    await page.getByRole('button', { name: /create user/i }).click();
    const dialog = page.getByRole('dialog');
    await expect(dialog.getByRole('combobox', { name: /company/i })).toBeVisible();
  });

  test('[QA-MAP:companies-crud] delete asks first, then removes the company', async ({ as }) => {
    const page = await as('admin1');
    await openCompany(page, COMPANY);
    await page.getByRole('button', { name: 'Delete company' }).click();
    const confirm = page.getByRole('dialog', { name: 'Delete this company?' });
    await expect(confirm).toContainText(COMPANY);
    await confirm.getByRole('button', { name: 'Delete company' }).click();
    await expect(page).toHaveURL(/\/admin\/companies$/);
    await expect(page.getByRole('columnheader', { name: 'Company' })).toBeVisible();
    await expect(page.getByRole('row').filter({ hasText: COMPANY })).toHaveCount(0);
  });

  test('[QA-MAP:companies-crud] clients cannot reach the Companies page or API', async ({ as, api }) => {
    const page = await as('client1');
    await page.goto('/admin/companies');
    await expect(page).toHaveURL(CLIENT_HOME);
    expect((await api('client1', 'GET', '/api/companies')).status()).toBe(403);
    expect((await api('admin1', 'GET', '/api/companies')).status()).toBe(200);
  });
});

test.describe('20. QA Map changes: build sheet and builder', () => {
  test('[QA-MAP:company-autofill] the build sheet fills the client company contact info in for them', async ({ fresh }) => {
    const client = await profileByEmail(CLIENT);
    const company = await companyOfProfile(client);
    expect(company).toBeTruthy();
    await rest(`form_drafts?form_id=eq.${ids.flow}&user_id=eq.${client.id}`, { method: 'DELETE' });

    const page = await fresh('client2');
    await go(page, '/forms/build-sheet');
    await page.getByRole('navigation', { name: 'Build sheet sections' }).getByRole('button', { name: /^Start,/ }).click();
    await expect(page.getByRole('heading', { name: 'Contacts', level: 3 })).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Company', exact: true })).toHaveValue(company!.name);
  });

  test.fixme('[QA-MAP:flow-edit] the QP Build Sheet flow card has an Edit action', async ({ as }) => {
    const page = await as('dev1');
    await go(page, '/dev/forms');
    await expect(flowCard(page).getByRole('button', { name: 'Edit' }).or(flowCard(page).getByRole('link', { name: 'Edit' }))).toBeVisible();
  });

  test.fixme('[QA-MAP:flow-edit] the flow edit view shows the modules as a canvas joined by arrows', async ({ as }) => {
    const page = await as('dev1');
    await go(page, '/dev/forms');
    await flowCard(page).getByRole('button', { name: 'Edit' }).or(flowCard(page).getByRole('link', { name: 'Edit' })).click();
    const canvas = page.getByRole('region', { name: /flow/i });
    await expect(canvas).toBeVisible();
    await expect(canvas.getByText('Start', { exact: true })).toBeVisible();
    expect(await canvas.locator('svg path, svg line').count()).toBeGreaterThan(0);
  });

  test.fixme('[QA-MAP:searchable-dropdowns] a long build sheet dropdown has a search box that filters it', async ({ as }) => {
    // The module editor's preview renders fields as the build sheet does.
    const page = await as('dev1');
    await go(page, await formPath(ids.form, true));
    await page.getByRole('region', { name: 'Main', exact: true }).getByRole('combobox', { name: 'Part' }).click();
    const search = page.getByRole('searchbox').or(page.getByRole('combobox', { name: /search/i }));
    await expect(search).toBeVisible();
    await search.fill('Part 2');
    await expect(page.getByRole('option')).toHaveCount(10); // Part 20-29
    await page.keyboard.press('Enter');
  });

  test.fixme('[QA-MAP:regex-presets] text validation offers presets, and a regex box only after choosing Custom', async ({ as }) => {
    const page = await as('dev1');
    await go(page, await formPath(ids.form, true));
    const field = page.locator('#field-type-code');
    await expect(field).toBeVisible();
    await expect(page.getByRole('textbox', { name: 'Pattern (regex)' })).toHaveCount(0);

    const preset = page.getByRole('combobox', { name: /pattern|format/i });
    await preset.click();
    await expect(page.getByRole('option', { name: 'Custom' })).toBeVisible();
    await page.getByRole('option', { name: 'Custom' }).click();
    await expect(page.getByRole('textbox', { name: /pattern|regex/i })).toBeVisible();
  });

  // "Forms" alone is the name of the staff builder section, so it is allowed there.
  test('[QA-MAP:terminology] one name for the product: no page says "Form" where it means a flow', async ({ as }) => {
    const found: string[] = [];
    const pages = [
      ['dev1', '/dev/forms', 'Forms', ['Forms']],
      ['dev1', '/admin', 'Dashboard', ['Forms']],
      ['client2', '/forms/build-sheet', 'QP Build Sheet', []],
      ['client2', '/submissions', 'Submission history', []],
    ] as const;
    for (const [key, path, title, allowed] of pages) {
      const page = await as(key);
      await go(page, path);
      await expect(page.getByRole('heading', { level: 1, name: title, exact: true })).toBeVisible();
      const texts = [
        ...(await page.getByRole('banner').getByRole('link').allInnerTexts()),
        ...(await page.getByRole('heading').allInnerTexts()),
        ...(await page.getByRole('main').getByRole('button').allInnerTexts()),
      ];
      found.push(...texts.filter((t) => /\bforms?\b/i.test(t) && !allowed.some((name) => name === t.trim())).map((t) => `${key} ${path}: ${t.trim()}`));
    }
    expect(found).toEqual([]);
  });
});

test.describe('20. QA Map changes: reviewing submissions', () => {
  test.fixme('[QA-MAP:review-actions] the details dialog has Approve, Request changes and Under review buttons', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page, MARK);
    const dialog = await openDialog(page, ids.review);
    for (const name of [/^approve$/i, /^request changes$/i, /under review/i]) {
      await expect(dialog.getByRole('button', { name })).toBeVisible();
    }
  });

  test.fixme('[QA-MAP:review-actions] Under review moves the submission with one click', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page, MARK);
    const dialog = await openDialog(page, ids.review);
    await dialog.getByRole('button', { name: /under review/i }).click();
    await expect.poll(async () => (await submission(ids.review)).status).toBe('under_review');
    await expect(row(page, ids.review)).toContainText(/under review/i);
  });

  test.fixme('[QA-MAP:review-actions] Approve approves the submission', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page, MARK);
    const dialog = await openDialog(page, ids.approve);
    await dialog.getByRole('button', { name: /^approve$/i }).click();
    const reason = dialog.getByLabel('Reason for this edit');
    if (await reason.isVisible()) {
      await reason.fill(`${MARK} approve`);
      await dialog.getByRole('button', { name: /^approve$/i }).click();
    }
    await expect.poll(async () => (await submission(ids.approve)).status).toBe('approved');
  });

  test.fixme('[QA-MAP:review-actions] Request changes sends it back to the client as changes requested', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page, MARK);
    const dialog = await openDialog(page, ids.changes);
    await dialog.getByRole('button', { name: /^request changes$/i }).click();
    const reason = dialog.getByLabel(/reason|what needs to change/i).first();
    if (await reason.isVisible()) {
      await reason.fill(`${MARK} please fix the quantity`);
      await dialog.getByRole('button', { name: /^request changes$|^send$/i }).last().click();
    }
    await expect(row(page, ids.changes)).toContainText(/changes requested/i);
  });
});

test.describe('20. QA Map changes: dashboard', () => {
  const latest = (page: Page) => page.getByRole('region', { name: 'Latest submissions' });

  async function openDashboard(page: Page) {
    await go(page, '/admin');
    await expect(latest(page).locator('tbody tr').first()).toBeVisible({ timeout: 20_000 });
  }

  test.fixme('[QA-MAP:dashboard-columns] Latest submissions columns are ID, Name, Email, Status, Received', async ({ as }) => {
    const page = await as('admin1');
    await openDashboard(page);
    const headers = (await latest(page).getByRole('columnheader').allInnerTexts()).map((h) => h.trim().toLowerCase());
    expect(headers).toEqual(['id', 'name', 'email', 'status', 'received']);
  });

  test.fixme('[QA-MAP:dashboard-columns] Received shows the time as well as the date', async ({ as }) => {
    const page = await as('admin1');
    await openDashboard(page);
    const received = await latest(page).locator('tbody tr td:last-child').allInnerTexts();
    expect(received.length).toBeGreaterThan(0);
    for (const cell of received) expect(cell).toMatch(/\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}/);
  });

  test.fixme('[QA-MAP:dashboard-columns] Name shows the client user, not their email', async ({ as }) => {
    const page = await as('admin1');
    await openDashboard(page);
    const names = await latest(page).locator('tbody tr td:nth-child(2)').allInnerTexts();
    expect(names.length).toBeGreaterThan(0);
    for (const name of names) expect(name).not.toMatch(/@/);
  });
});
