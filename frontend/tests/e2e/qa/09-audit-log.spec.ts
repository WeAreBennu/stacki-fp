// Checklist section 9: Audit log (`/admin/audit`)
// This file makes its own edits (admin1 changes status, admin2 changes
// notes) so it does not depend on sections 7-8 running first.

import type { Page } from '@playwright/test';
import { removeForms } from './support/cleanup';
import { auditFor, createForm, createSubmission, submission } from './support/data';
import { RUN_ID } from './support/env';
import { expect, test, waitForAccessCheck } from './support/fixtures';
import { formAData, FORM_A_STEPS } from './support/schemas';

const MARK = `${RUN_ID}-audit`;
const ids = { form: '', sub: '' };

test.beforeAll(async () => {
  ids.form = await createForm(`${MARK} form`, FORM_A_STEPS);
  ids.sub = await createSubmission(ids.form, 'client1@acme.example.com', formAData(`${MARK} sub`));
});
test.afterAll(async () => removeForms([ids.form]));

async function openAudit(page: Page) {
  await page.goto('/admin/audit');
  await waitForAccessCheck(page);
  await expect(page.getByRole('heading', { name: 'Audit log', level: 1 })).toBeVisible();
}

const entryRows = (page: Page) =>
  page.locator('tbody').getByRole('row').filter({ hasText: ids.sub.slice(0, 8) });

test.describe('9. Audit log (`/admin/audit`)', () => {
  test('Each edit from sections 7-8 has an entry with the right actor (admin1 vs admin2), action, old/new data', async ({ as, api }) => {
    const v1 = (await submission(ids.sub)).version;
    expect((await api('admin1', 'PATCH', `/api/submissions/${ids.sub}`, {
      status: 'under_review', edit_reason: `${MARK} a1`, expected_version: v1,
    })).status()).toBe(200);
    expect((await api('admin2', 'PATCH', `/api/submissions/${ids.sub}`, {
      review_notes: `${MARK} notes by admin2`, edit_reason: `${MARK} a2`, expected_version: v1 + 1,
    })).status()).toBe(200);
    expect(await auditFor(ids.sub)).toHaveLength(2);

    const page = await as('admin1');
    await openAudit(page);
    const rows = entryRows(page);
    await expect(rows).toHaveCount(2);
    await expect(rows.filter({ hasText: 'admin1@qp.local' })).toContainText('UPDATE');
    await expect(rows.filter({ hasText: 'admin2@qp.local' })).toContainText('UPDATE');

    await rows.filter({ hasText: 'admin2@qp.local' }).getByRole('button', { name: 'View details' }).click();
    const dialog = page.getByRole('dialog', { name: 'Audit log details' });
    await expect(dialog.getByText('admin2@qp.local')).toBeVisible();
    await expect(dialog.getByText('review_notes', { exact: true })).toBeVisible();
    // exact: the form_data diff below also contains this text inside its JSON
    await expect(dialog.getByText(`${MARK} notes by admin2`, { exact: true })).toBeVisible();
  });

  test('Filters narrow results; old/new data is readable', async ({ as, api }) => {
    const v = (await submission(ids.sub)).version;
    await api('admin1', 'PATCH', `/api/submissions/${ids.sub}`, {
      status: 'approved', edit_reason: `${MARK} approve`, expected_version: v,
    });
    const page = await as('admin1');
    await openAudit(page);
    const total = page.getByText(/\d+ total entr(y|ies)/);
    const before = Number((await total.innerText()).split(' ')[0]);

    const filtered = page.waitForResponse(r => r.url().includes('/api/audit?') && r.url().includes('resource_type=submission'));
    await page.getByRole('button', { name: 'submission', exact: true }).click();
    await filtered;
    await page.getByRole('button', { name: 'UPDATE', exact: true }).click();
    await expect(page.locator('tbody').getByRole('row').first()).toContainText('UPDATE');
    const after = Number((await total.innerText()).split(' ')[0]);
    expect(after).toBeLessThanOrEqual(before);
    for (const text of await page.locator('tbody tr td:nth-child(4)').allInnerTexts()) {
      expect(text).toContain('submission');
    }

    await entryRows(page).first().getByRole('button', { name: 'View details' }).click();
    const dialog = page.getByRole('dialog', { name: 'Audit log details' });
    await expect(dialog.getByRole('columnheader', { name: 'Before' }).first()).toBeVisible();
    await expect(dialog.getByRole('columnheader', { name: 'After' }).first()).toBeVisible();
    await expect(dialog.getByText('approved', { exact: true })).toBeVisible();
  });
});
