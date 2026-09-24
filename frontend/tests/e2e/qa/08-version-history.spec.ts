// Checklist section 8: Version history (#45)
// The edit dialog has no form_data editor, so form_data edits go through
// the same PATCH /api/submissions/{id} the app exposes, as admin1.

import { removeForms, versionedFixture } from './support/cleanup';
import { auditFor, createForm, createSubmission, submission, versions } from './support/data';
import { RUN_ID } from './support/env';
import { expect, test } from './support/fixtures';
import { formAData, FORM_A_STEPS } from './support/schemas';
import { openDialog, openSubmissions } from './support/submissions';

const MARK = `${RUN_ID}-versions`;
const ids = { form: '', edited: '', statusOnly: '', untouched: '' };

test.beforeAll(async () => {
  ids.form = await createForm(`${MARK} form`, FORM_A_STEPS);
  ids.edited = await versionedFixture(FORM_A_STEPS, formAData('e2e-fixture versioned'));
  ids.statusOnly = await createSubmission(ids.form, 'client1@acme.example.com', formAData(`${MARK} status`));
  ids.untouched = await createSubmission(ids.form, 'client2@globex.example.com', formAData(`${MARK} untouched`));
});
// ids.edited is the long-lived fixture from versionedFixture(); it is not
// part of ids.form, so removeForms leaves nothing undeletable behind.
test.afterAll(async () => removeForms([ids.form]));

test.describe('8. Version history (#45)', () => {
  test('Edit a submission\'s form_data with a reason - new entry under "Show version history"', async ({ as, api }) => {
    const reason = `${MARK} fix customer name`;
    const current = await submission(ids.edited);
    const res = await api('admin1', 'PATCH', `/api/submissions/${ids.edited}`, {
      form_data: formAData(`${MARK} edited v2`), edit_reason: reason, expected_version: current.version,
    });
    expect(res.status()).toBe(200);
    expect((await versions(ids.edited)).filter(v => v.edit_reason === reason)).toHaveLength(1);

    const page = await as('admin1');
    await openSubmissions(page);
    const dialog = await openDialog(page, ids.edited);
    await dialog.getByRole('button', { name: 'Show version history' }).click();
    await expect(dialog.getByText(reason)).toBeVisible();
  });

  test('Status-only edit - no new version entry (audit log only)', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    const dialog = await openDialog(page, ids.statusOnly);
    await dialog.getByLabel('Status').selectOption('under_review');
    await dialog.getByLabel('Reason for this edit').fill(`${MARK} start review`);
    await dialog.getByRole('button', { name: 'Save' }).click();
    await expect(dialog).toBeHidden();

    expect(await versions(ids.statusOnly)).toHaveLength(0);
    const audit = await auditFor(ids.statusOnly);
    expect(audit).toHaveLength(1);
    expect(audit[0].new_data.status).toBe('under_review');

    const reopened = await openDialog(page, ids.statusOnly);
    await reopened.getByRole('button', { name: 'Show version history' }).click();
    await expect(reopened.getByText('No edits to form data yet.')).toBeVisible();
  });

  test('Submission never edited - version history shows an empty state, not an error', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    const dialog = await openDialog(page, ids.untouched);
    await dialog.getByRole('button', { name: 'Show version history' }).click();
    await expect(dialog.getByText('No edits to form data yet.')).toBeVisible();
    await expect(dialog.getByText('Failed to load version history')).toHaveCount(0);
  });
});
