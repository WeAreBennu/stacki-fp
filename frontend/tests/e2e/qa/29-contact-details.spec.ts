// Issue #125: account contact details. My account has a Contact details
// section (own phone, secondary contact), saved through PUT
// /api/profile/contact and audited. A new build sheet starts with them in its
// header (the user's own secondary contact wins over the company main
// contact); an existing draft keeps the values it saved; a submission keeps the values
// as entered. "Save these changes to my account" writes edited header values
// back. Needs the seeded QA users and companies (scripts/seed-qa-users.ts) and
// build sheet modules.

import type { Page } from '@playwright/test';
import { emptyAnswers } from '../../../src/lib/flows/answers';
import { setWaferPrep } from '../../../src/lib/flows/builds';
import { ACCOUNTS } from './support/accounts';
import { clearClient, completeAnswers, flowFormId, latestModules, latestSubmission, putDraft } from './support/buildSheet';
import { profileByEmail, rest } from './support/db';
import { axeViolations, expect, test, waitForAccessCheck, waitForHydration } from './support/fixtures';

test.describe.configure({ mode: 'serial' });

const CLIENT = ACCOUNTS.client1.email;
const EMPTY = { phone: null, secondary_contact_name: null, secondary_contact_email: null, secondary_contact_phone: null };
const PROXY = { phone: '+1 512 555 0170', secondary_contact_name: 'Pat Proxy', secondary_contact_email: 'pat.proxy@acme.example.com', secondary_contact_phone: '+1 512 555 0171' };
let formId = '';

// Service role: the trigger only refuses signed-in sessions.
const setContact = (values: Record<string, string | null>) =>
  rest(`profiles?email=eq.${encodeURIComponent(CLIENT)}`, { method: 'PATCH', body: JSON.stringify(values) });
const contactOf = async (email: string) =>
  (await rest<Record<string, string | null>[]>(`profiles?email=eq.${encodeURIComponent(email)}&select=phone,secondary_contact_name,secondary_contact_email,secondary_contact_phone`))[0];

test.beforeAll(async () => {
  formId = await flowFormId();
});
test.afterAll(async () => {
  await setContact(EMPTY);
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

test.describe('29. Contact details', () => {
  test('My account edits the contact details, announces the save and audits it', async ({ as }) => {
    await setContact(EMPTY);
    const page = await as('client1');
    await go(page, '/account');
    const section = page.getByRole('region', { name: 'Contact details' });
    await section.getByRole('textbox', { name: 'Your phone' }).fill(PROXY.phone);
    await section.getByRole('textbox', { name: 'Secondary contact name' }).fill(PROXY.secondary_contact_name);
    await section.getByRole('textbox', { name: 'Secondary contact email' }).fill(PROXY.secondary_contact_email);
    await section.getByRole('textbox', { name: 'Secondary contact phone' }).fill(PROXY.secondary_contact_phone);
    await section.getByRole('button', { name: 'Save contact details' }).click();
    await expect(section.getByRole('status')).toHaveText('Your contact details are saved.');
    expect(await contactOf(CLIENT)).toEqual(PROXY);

    const { id } = await profileByEmail(CLIENT);
    const audits = await rest<{ new_data: Record<string, string> }[]>(
      `audit_log?resource_type=eq.profile&resource_id=eq.${id}&order=created_at.desc&limit=1&select=new_data`,
    );
    expect(audits[0].new_data.phone).toBe(PROXY.phone);
  });

  test('the section is labelled, shows field errors and passes an axe WCAG 2.1 AA scan', async ({ as }) => {
    const page = await as('client1');
    await go(page, '/account');
    const section = page.getByRole('region', { name: 'Contact details' });
    await expect(section.getByRole('group', { name: 'Secondary contact (optional)' })).toBeVisible();
    await section.getByRole('textbox', { name: 'Secondary contact email' }).fill('');
    await section.getByRole('button', { name: 'Save contact details' }).click();
    await expect(section.getByText('Enter the secondary contact email')).toBeVisible();
    expect(await axeViolations(page, 'main')).toEqual([]);
  });

  test('a user cannot change another user\'s contact details through the API', async ({ api }) => {
    const before = await contactOf(ACCOUNTS.client2.email);
    expect((await api('client1', 'PUT', '/api/profile/contact', { phone: '+1 000' })).status()).toBe(200);
    expect(await contactOf(ACCOUNTS.client2.email)).toEqual(before);
    await setContact(PROXY);
  });

  test('a new build sheet starts with the own name, email, phone and secondary contact', async ({ fresh }) => {
    await clearClient(formId);
    const page = await fresh('client1');
    await openContacts(page);
    await expect(page.getByRole('textbox', { name: 'Your name' })).toHaveValue('Casey Acme');
    await expect(page.getByRole('textbox', { name: 'Your email' })).toHaveValue(CLIENT);
    await expect(page.getByRole('textbox', { name: 'Your phone' })).toHaveValue(PROXY.phone);
    const secondary = page.getByRole('group', { name: 'Secondary contacts 1 of 1' });
    await expect(secondary.getByRole('textbox', { name: /^Name/ })).toHaveValue(PROXY.secondary_contact_name);
    await expect(secondary.getByRole('textbox', { name: /^Email/ })).toHaveValue(PROXY.secondary_contact_email);
  });

  test('an existing draft keeps its own header values', async ({ fresh }) => {
    const { pins } = await latestModules();
    await putDraft(formId, { ...emptyAnswers(), start: { contacts: { your_phone: '+1 (as typed)' } } }, pins, { section: 'start', step: 0 });
    const page = await fresh('client1');
    await openContacts(page);
    await expect(page.getByRole('textbox', { name: 'Your phone' })).toHaveValue('+1 (as typed)');
  });

  test('save these changes to my account: the edited phone goes to the account, the submission keeps it', async ({ fresh }) => {
    const { modules, pins } = await latestModules();
    const complete = completeAnswers(modules, setWaferPrep(emptyAnswers(), true)); // an order needs a service
    const contacts = { ...complete.start.contacts, your_phone: '+1 512 555 0199', add_secondary: 'no' };
    await putDraft(formId, { ...complete, start: { ...complete.start, contacts } }, pins, { section: 'review', step: 0 });

    const page = await fresh('client1');
    await go(page, '/forms/build-sheet');
    await page.getByRole('checkbox', { name: 'Save these changes to my account' }).check();
    await page.getByRole('button', { name: 'Submit', exact: true }).click();
    await expect(page.getByText('Build sheet submitted.')).toBeVisible();
    // The secondary contact was left off this sheet, so the account keeps it.
    expect(await contactOf(CLIENT)).toEqual({ ...PROXY, phone: '+1 512 555 0199' });

    // A later account edit never changes the submission.
    await setContact({ phone: '+1 512 555 0000' });
    expect((await latestSubmission(formId)).form_data.start.contacts.your_phone).toBe('+1 512 555 0199');
  });
});
