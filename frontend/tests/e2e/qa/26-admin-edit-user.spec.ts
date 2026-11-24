// Issue #197: an admin edits a user's details and sign-in email from User
// management, and reactivates a deactivated user. An email change moves both
// the sign-in (auth.users) and profiles.email, after a confirmation step, and
// the user then signs in with the new address. Every change is audited with
// old and new values. Developers still get 403 from PATCH /api/users/[id].
//
// The edited account is a developer so the sign-in check works in either
// client sign-in mode (a client's password session is refused in email_link).
// Serial: each test builds on the previous one's changes.

import type { Page } from '@playwright/test';
import { ACCOUNTS } from './support/accounts';
import { passwordGrant } from './support/auth';
import { companyBySlug, profileByEmail, rest } from './support/db';
import { axeViolations, expect, test, waitForAccessCheck } from './support/fixtures';
import { provisionUser, removeUsers, runEmail } from './support/provision';

test.describe.configure({ mode: 'serial' });

const ORIGINAL = runEmail('edit-me');
const MOVED = runEmail('edit-me-moved');
const OTHER = runEmail('edit-other');
const PASSWORD = 'Edit!Staff#Pass1';

test.beforeAll(async () => {
  await provisionUser({ email: ORIGINAL, role: 'developer', password: PASSWORD });
  await provisionUser({ email: OTHER, role: 'client' });
});
test.afterAll(async () => {
  await removeUsers([ORIGINAL, MOVED, OTHER]);
});

async function openUsers(page: Page) {
  await page.goto('/admin/users');
  await waitForAccessCheck(page);
  await expect(page.getByText('Loading users...')).toHaveCount(0);
}

async function openEdit(page: Page, email: string) {
  await openUsers(page);
  await page.getByRole('button', { name: `Edit ${email}` }).click();
  return page.getByRole('dialog', { name: 'Edit user' });
}

const lastUserAudit = (id: string) =>
  rest<{ old_data: unknown; new_data: unknown }[]>(
    `audit_log?resource_type=eq.user&resource_id=eq.${id}&order=created_at.desc&limit=1&select=old_data,new_data`,
  ).then((rows) => rows[0]);

test.describe('26. Admin edits a user', () => {
  test('the Edit user dialog passes an axe WCAG 2.1 AA scan and Escape closes it', async ({ as }) => {
    const page = await as('admin1');
    const dialog = await openEdit(page, ORIGINAL);
    await expect(dialog.getByLabel('First name')).toBeFocused();
    expect(await axeViolations(page, '[role="dialog"]')).toEqual([]);
    await page.keyboard.press('Escape');
    await expect(dialog).toHaveCount(0);
  });

  test('names, job title and company are saved and audited with old and new values', async ({ as }) => {
    const page = await as('admin1');
    const dialog = await openEdit(page, ORIGINAL);
    await dialog.getByLabel('First name').fill('Grace');
    await dialog.getByLabel('Last name').fill('Hopper');
    await dialog.getByLabel('Job title').fill('Rear Admiral');
    // Picked from the active companies (#198); optional for staff.
    await dialog.getByLabel(/^Company/).selectOption({ label: 'Acme Semiconductor' });
    await dialog.getByRole('button', { name: 'Save changes' }).click();

    await expect(page.getByRole('status')).toHaveText(`Saved changes to ${ORIGINAL}`);
    const acme = (await companyBySlug('acme-semiconductor')).id;
    const profile = await profileByEmail(ORIGINAL);
    expect(profile).toMatchObject({ first_name: 'Grace', last_name: 'Hopper', job_title: 'Rear Admiral', company_id: acme });
    const audit = await lastUserAudit(profile.id);
    expect(audit.new_data).toEqual({ first_name: 'Grace', last_name: 'Hopper', job_title: 'Rear Admiral', company_id: acme });
    expect(audit.old_data).toMatchObject({ first_name: 'Test', last_name: 'User', job_title: null });
  });

  test('an email another account uses is refused with a clear message, and nothing changes', async ({ as }) => {
    const page = await as('admin1');
    const dialog = await openEdit(page, ORIGINAL);
    await dialog.getByLabel('Email').fill(OTHER);
    await dialog.getByRole('button', { name: 'Save changes' }).click();
    await dialog.getByRole('button', { name: 'Change email and save' }).click();

    await expect(dialog.getByRole('alert')).toHaveText('Another account already uses that email');
    expect((await profileByEmail(ORIGINAL)).email).toBe(ORIGINAL);
    expect(await passwordGrant(ORIGINAL, PASSWORD)).toBeTruthy();
  });

  test('a confirmed email change moves the sign-in: the new address works, the old one does not', async ({ as }) => {
    const page = await as('admin1');
    const dialog = await openEdit(page, ORIGINAL);
    await dialog.getByLabel('Email').fill(MOVED);
    await dialog.getByRole('button', { name: 'Save changes' }).click();

    const confirm = dialog.getByRole('button', { name: 'Change email and save' });
    await expect(confirm).toBeFocused();
    await expect(dialog).toContainText(`changes from ${ORIGINAL} to ${MOVED}`);
    await confirm.click();

    await expect(page.getByRole('status')).toHaveText(`Saved ${ORIGINAL}. They now sign in with ${MOVED}.`);
    const profile = await profileByEmail(MOVED);
    expect((await lastUserAudit(profile.id)).new_data).toEqual({ email: MOVED });
    expect(await passwordGrant(MOVED, PASSWORD)).toBeTruthy();
    await expect(passwordGrant(ORIGINAL, PASSWORD)).rejects.toThrow();
  });

  test('a deactivated user can be reactivated from the table, audited', async ({ as }) => {
    const page = await as('admin1');
    await openUsers(page);
    await page.getByRole('button', { name: `Deactivate ${MOVED}` }).click();
    await expect(page.getByRole('status')).toHaveText(`Deactivated ${MOVED}`);
    await page.getByRole('button', { name: `Reactivate ${MOVED}` }).click();

    await expect(page.getByRole('status')).toHaveText(`Reactivated ${MOVED}`);
    const profile = await profileByEmail(MOVED);
    expect(profile.is_active).toBe(true);
    expect(await lastUserAudit(profile.id)).toEqual({ old_data: { is_active: false }, new_data: { is_active: true } });
  });

  test('a developer cannot edit a user: PATCH answers 403', async ({ api }) => {
    const { id } = await profileByEmail(MOVED);
    const res = await api('dev1', 'PATCH', `/api/users/${id}`, { first_name: 'Nope' });
    expect(res.status()).toBe(403);
    expect((await profileByEmail(MOVED)).first_name).toBe('Grace');
  });

  test('an admin cannot change their own role or active status through PATCH', async ({ api }) => {
    const { id } = await profileByEmail(ACCOUNTS.admin1.email);
    const role = await api('admin1', 'PATCH', `/api/users/${id}`, { role: 'client' });
    expect(role.status()).toBe(403);
    expect(await role.json()).toEqual({ error: "You can't change your own role" });
    const off = await api('admin1', 'PATCH', `/api/users/${id}`, { is_active: false });
    expect(off.status()).toBe(403);
    expect(await profileByEmail(ACCOUNTS.admin1.email)).toMatchObject({ role: 'admin', is_active: true });
  });
});
