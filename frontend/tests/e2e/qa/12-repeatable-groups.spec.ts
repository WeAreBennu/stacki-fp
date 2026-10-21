// Repeatable row groups (#115): build a group in the builder, fill it as a
// client (keyboard add/remove, a waive toggle, minRows), and read it back in
// the admin view. Tests run in order and share the form built by the first.

import type { Locator, Page } from '@playwright/test';
import { addField, builderPanel, saveForm, startForm } from './support/builder';
import { removeForms } from './support/cleanup';
import { grant, submissionsFor } from './support/data';
import { rest } from './support/db';
import { RUN_ID } from './support/env';
import { axeViolations, expect, test } from './support/fixtures';
import { openForm, submit, SUCCESS } from './support/fill';
import { openDialog, openSubmissions } from './support/submissions';

test.describe.configure({ mode: 'serial' });

const NAME = `${RUN_ID} repeatable groups`;
const created: string[] = [];
const form = { id: '', stepId: '', toggleId: '', submissionId: '' };
test.afterAll(async () => removeForms(created));

async function pick(page: Page, combobox: Locator, option: string) {
  await combobox.click();
  await page.getByRole('option', { name: option, exact: true }).click();
}

const rowsOf = (page: Page) => page.getByRole('group', { name: /^Wafers \d+ of \d+$/ });
const lotIn = (row: Locator) => row.getByRole('textbox', { name: /^Lot/ });
const qtyIn = (row: Locator) => row.getByRole('spinbutton', { name: /^Quantity/ });

test.describe('Repeatable row groups (#115)', () => {
  test('dev1 builds a group with child fields, row limits, a waive toggle and a row rule', async ({ as }) => {
    const page = await as('dev1');
    await startForm(page, NAME);
    await addField(page, 0, { id: 'wafers', label: 'Wafers', type: 'Repeatable Rows (Group)' });
    const card = builderPanel(page).locator('.bg-white.border-2').first();
    await card.getByRole('spinbutton', { name: 'Minimum rows' }).fill('2');
    await card.getByRole('spinbutton', { name: 'Maximum rows' }).fill('6');

    const children = card.locator('.bg-white.border-2');
    for (const [index, [label, type, required]] of ([
      ['Lot', 'Text', true],
      ['Quantity', 'Number', false],
      ['Wafer ID', 'Text', true],
    ] as const).entries()) {
      await card.getByRole('button', { name: 'Add child field' }).click();
      const child = children.nth(index);
      await child.getByPlaceholder('Field Label').fill(label);
      if (type !== 'Text') await pick(page, child.getByRole('combobox', { name: 'Type' }), type);
      if (required) await child.getByRole('checkbox', { name: 'Required field' }).check();
    }

    await card.getByRole('button', { name: 'Add row toggle' }).click();
    await card.getByRole('textbox', { name: 'Toggle label' }).fill('Waive wafer ID');
    await pick(page, card.getByRole('combobox', { name: 'Toggle child' }), 'Wafer ID');
    await pick(page, card.getByRole('combobox', { name: 'Toggle mode' }), 'Waive (not needed)');

    await card.getByRole('button', { name: 'Add row rule' }).click();
    const rule = card.getByRole('group', { name: 'Row rule 1' });
    await pick(page, rule.getByRole('combobox', { name: 'Rows to check' }), 'Every row matches');
    await pick(page, rule.getByRole('combobox', { name: 'Column' }), 'Quantity');
    await pick(page, rule.getByRole('combobox', { name: 'Condition' }), 'is greater than');
    await rule.getByRole('spinbutton', { name: 'Value' }).fill('0');
    await rule.getByRole('textbox', { name: 'Error message' }).fill('Every quantity must be above 0');

    form.id = await saveForm(page);
    created.push(form.id);
    const [row] = await rest<any[]>(`form_schemas?id=eq.${form.id}`);
    const [step] = row.schema.steps;
    const group = step.fields[0];
    form.stepId = step.id;
    form.toggleId = group.rowToggles[0].id;
    expect(group).toMatchObject({ id: 'wafers', type: 'group', minRows: 2, maxRows: 6 });
    expect(group.children.map((c: any) => [c.id, c.type, !!c.validation?.required])).toEqual([
      ['lot', 'text', true],
      ['quantity', 'number', false],
      ['wafer_id', 'text', true],
    ]);
    expect(group.rowToggles).toEqual([{ id: form.toggleId, label: 'Waive wafer ID', childId: 'wafer_id', mode: 'waive' }]);
    expect(group.validation.rows).toEqual([
      { aggregate: { kind: 'allRows', child: 'quantity' }, operator: 'gt', value: 0, message: 'Every quantity must be above 0' },
    ]);
  });

  test('client1 is refused below minRows, in the form and by the API', async ({ as, api }) => {
    await grant(form.id, 'client1@acme.example.com');
    const page = await as('client1');
    await openForm(page, form.id, NAME);
    await expect(rowsOf(page)).toHaveCount(2);
    await page.getByRole('checkbox', { name: 'Waive wafer ID' }).check();
    await expect(page.getByRole('textbox', { name: /^Wafer ID/ })).toHaveCount(0);
    await lotIn(rowsOf(page).first()).fill('LOT-1');
    await qtyIn(rowsOf(page).first()).fill('5');
    await submit(page);
    await expect(page.getByText('Wafers needs at least 2 rows')).toBeVisible();
    await expect(page.getByText(SUCCESS)).toHaveCount(0);

    const res = await api('client1', 'POST', `/api/forms/${form.id}/submit`, {
      data: { [form.stepId]: { wafers: [{ lot: 'LOT-1', quantity: 5 }, {}], wafers__toggles: { [form.toggleId]: true } } },
    });
    expect(res.status()).toBe(400);
    expect((await res.json()).details).toEqual({ [`${form.stepId}.wafers`]: 'Wafers needs at least 2 rows' });
    expect(await submissionsFor(form.id)).toHaveLength(0);
  });

  test('client1 adds three rows by keyboard, removes one, and submits the rows', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, form.id, NAME);
    await page.getByRole('checkbox', { name: 'Waive wafer ID' }).check();
    const rows = rowsOf(page);
    await lotIn(rows.nth(0)).fill('LOT-1');
    await qtyIn(rows.nth(0)).fill('0');
    await lotIn(rows.nth(1)).fill('LOT-2');
    await qtyIn(rows.nth(1)).fill('3');

    const add = page.getByRole('button', { name: 'Add another' });
    for (const n of [3, 4, 5]) {
      await add.focus();
      await page.keyboard.press('Enter');
      await expect(rows).toHaveCount(n);
      await expect(lotIn(rows.nth(n - 1))).toBeFocused();
      await page.keyboard.type(`LOT-${n}`);
      await page.keyboard.press('Tab');
      await expect(qtyIn(rows.nth(n - 1))).toBeFocused();
      await page.keyboard.type('2');
    }

    await page.getByRole('button', { name: 'Remove row 3' }).focus();
    await page.keyboard.press('Enter');
    await expect(rows).toHaveCount(4);
    await expect(page.getByRole('status').filter({ hasText: 'Row 3 removed' })).toHaveCount(1);
    await expect(lotIn(rows.nth(2))).toBeFocused();
    await expect(lotIn(rows.nth(2))).toHaveValue('LOT-4');

    await submit(page);
    await expect(page.getByText('Every quantity must be above 0')).toBeVisible();
    await qtyIn(rows.nth(0)).fill('5');
    await submit(page);
    await expect(page.getByText(SUCCESS)).toBeVisible();

    const [stored] = await submissionsFor(form.id);
    form.submissionId = stored.id;
    expect(stored.form_data[form.stepId]).toEqual({
      wafers: [
        { lot: 'LOT-1', quantity: 5 },
        { lot: 'LOT-2', quantity: 3 },
        { lot: 'LOT-4', quantity: 2 },
        { lot: 'LOT-5', quantity: 2 },
      ],
      wafers__toggles: { [form.toggleId]: true },
    });
  });

  test('admin1 sees the stored rows and the toggle by its label', async ({ as }) => {
    const page = await as('admin1');
    await openSubmissions(page);
    const dialog = await openDialog(page, form.submissionId);
    await expect(dialog.getByText('Waive wafer ID: Yes')).toBeVisible();
    const table = dialog.getByRole('table', { name: 'wafers' });
    await expect(table.getByRole('row')).toHaveCount(5);
    await expect(table).toContainText('LOT-4');
    await expect(table).not.toContainText('LOT-3');
  });

  // Colour contrast is filtered out: it is tracked on its own in #62.
  test('the fill-out page with a group passes an axe WCAG 2.1 AA scan', async ({ as }) => {
    const page = await as('client1');
    await openForm(page, form.id, NAME);
    await page.getByRole('button', { name: 'Add another' }).click();
    await expect(rowsOf(page)).toHaveCount(3);
    const violations = (await axeViolations(page)).filter(v => !v.startsWith('color-contrast'));
    expect(violations).toEqual([]);
  });
});
