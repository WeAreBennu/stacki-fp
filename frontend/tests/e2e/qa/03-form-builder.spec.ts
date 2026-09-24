// Checklist section 3: Form builder (dev1) (#80, #83)

import { addField, clickSave, saveForm, startForm } from './support/builder';
import { removeForms } from './support/cleanup';
import { createForm, formsNamed, formPath } from './support/data';
import { rest } from './support/db';
import { RUN_ID } from './support/env';
import { axeViolations, expect, test } from './support/fixtures';
import { SINGLE_STEP, TINY } from './support/schemas';

const created: string[] = [];
test.afterAll(async () => removeForms(created));

test.describe('3. Form builder (dev1) (#80, #83)', () => {
  test('Create **Form A** at `/dev/forms/new` with: text, number, unit (length), select, radio group, required checkbox group ("Services Required"), a `showIf` field depending on the checkbox group, and a file field', async ({ as }) => {
    const page = await as('dev1');
    const name = `${RUN_ID} Form A`;
    await startForm(page, name);
    await addField(page, 0, { id: 'customer', label: 'Customer name', type: 'Text' });
    await addField(page, 0, { id: 'quantity', label: 'Quantity', type: 'Number' });
    await addField(page, 0, { id: 'thickness', label: 'Die thickness', type: 'Unit (Number + Unit)', units: [['Millimeters', 'mm', 1000], ['Microns', 'um', 1]] });
    await addField(page, 0, { id: 'package', label: 'Package', type: 'Dropdown', options: [['QFN', 'qfn'], ['BGA', 'bga']] });
    await addField(page, 0, { id: 'priority', label: 'Priority', type: 'Radio Buttons', options: [['Standard', 'standard'], ['Rush', 'rush']] });
    await addField(page, 0, { id: 'services', label: 'Services Required', type: 'Checkboxes', required: true, options: [['Dicing', 'dicing'], ['Assembly', 'assembly']] });
    await addField(page, 0, { id: 'drawing', label: 'Drawing', type: 'File Upload' });
    await page.getByRole('button', { name: 'Add Step' }).click();
    await addField(page, 1, { id: 'dicing_notes', label: 'Dicing notes', type: 'Text', showIf: { fieldLabel: 'Services Required', operator: 'contains', value: 'dicing' } });

    const id = await saveForm(page);
    created.push(id);
    const [row] = await rest<any[]>(`form_schemas?id=eq.${id}`);
    const [step1, step2] = row.schema.steps;
    expect(step1.fields.map((f: any) => [f.id, f.type])).toEqual([
      ['customer', 'text'], ['quantity', 'number'], ['thickness', 'unit'], ['package', 'select'],
      ['priority', 'radio'], ['services', 'checkbox'], ['drawing', 'file'],
    ]);
    expect(step1.fields[5].validation.required).toBe(true);
    expect(step1.fields[5].options).toEqual([{ label: 'Dicing', value: 'dicing' }, { label: 'Assembly', value: 'assembly' }]);
    expect(step2.fields[0].showIf.rules).toEqual([{ field: `${step1.id}.services`, operator: 'contains', value: 'dicing' }]);
  });

  test('Save, then Save again - URL moves to `/dev/forms/{slug}/edit` and no duplicate appears in the list', async ({ as }) => {
    const page = await as('dev1');
    const name = `${RUN_ID} save twice`;
    await startForm(page, name);
    await addField(page, 0, { id: 'note', label: 'Note', type: 'Text' });
    created.push(await saveForm(page));
    await expect(page.getByLabel('Form Name')).toHaveValue(name);
    await clickSave(page);
    await expect(page.getByText('Form saved successfully!')).toBeVisible();
    expect(await formsNamed(name)).toHaveLength(1);
    await page.goto('/dev/forms');
    await expect(page.getByText(name, { exact: true })).toHaveCount(1);
  });

  test('Reload the edit page - changes persisted', async ({ as }) => {
    const id = await createForm(`${RUN_ID} reload`, TINY);
    created.push(id);
    const page = await as('dev1');
    await page.goto(await formPath(id, true));
    await expect(page.getByLabel('Form Name')).toHaveValue(`${RUN_ID} reload`);
    await page.getByLabel('Description', { exact: true }).first().fill('changed by e2e');
    await clickSave(page);
    await expect(page.getByText('Form saved successfully!')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Description', { exact: true }).first()).toHaveValue('changed by e2e');
  });

  test('Preview from `/dev/forms` opens `/forms/{slug}` (no 404)', async ({ as }) => {
    const name = `${RUN_ID} preview`;
    const id = await createForm(name, TINY);
    created.push(id);
    const page = await as('dev1');
    await page.goto('/dev/forms');
    const card = page.locator('div.rounded-lg').filter({ has: page.getByText(name, { exact: true }) }).last();
    const [popup] = await Promise.all([page.waitForEvent('popup'), card.getByRole('button', { name: 'Preview' }).click()]);
    await expect(popup).toHaveURL(new RegExp(`${await formPath(id)}$`));
    await expect(popup.getByRole('heading', { name })).toBeVisible();
  });

  test('Create **Form B** (anything small) for the access tests', async ({ as }) => {
    const page = await as('dev1');
    const name = `${RUN_ID} Form B`;
    await startForm(page, name);
    await addField(page, 0, { id: 'po_number', label: 'PO number', type: 'Text' });
    created.push(await saveForm(page));
    expect(await formsNamed(name)).toHaveLength(1);
  });

  test('Keyboard: Tab into checkbox and radio groups, Space/arrows toggle, focus ring visible', async ({ as }) => {
    const id = await createForm(`${RUN_ID} keyboard`, SINGLE_STEP);
    created.push(id);
    const page = await as('dev1');
    await page.goto(await formPath(id));
    await page.getByLabel('Reference').focus();

    await page.keyboard.press('Tab');
    const first = page.getByRole('checkbox', { name: 'Back grinding' });
    await expect(first).toBeFocused();
    await page.keyboard.press('Space');
    await expect(first).toBeChecked();
    const ring = await first.evaluate(el => {
      const s = getComputedStyle(el);
      return s.outlineStyle !== 'none' || s.boxShadow !== 'none';
    });
    expect(ring, 'focused checkbox shows a focus ring').toBe(true);

    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await page.keyboard.press('Tab');
    await expect(page.getByRole('radio', { name: 'Standard' })).toBeFocused();
    await page.keyboard.press('ArrowDown');
    await expect(page.getByRole('radio', { name: 'Rush' })).toBeChecked();

    await expect(page.getByRole('group', { name: /Services Required/ })).toBeVisible();
  });

  // NEW bug found by this suite (no issue yet): axe reports
  // aria-progressbar-name (FormProgress bar has no accessible name) and
  // color-contrast (the "Step 1 of 1" muted text, which is also a misused
  // role="alert", and a primary button). Remove .fail (plain test()) once fixed.
  test.fail('Keyboard: fill-out form with checkbox and radio groups passes an axe WCAG 2.1 AA scan (known bug #102)', async ({ as }) => {
    const id = await createForm(`${RUN_ID} axe`, SINGLE_STEP);
    created.push(id);
    const page = await as('dev1');
    await page.goto(await formPath(id));
    await expect(page.getByRole('group', { name: /Services Required/ })).toBeVisible();
    expect(await axeViolations(page)).toEqual([]);
  });

  test('Screen reader (NVDA): group question is announced as the fieldset legend', async () => {
    test.skip(true, 'manual: needs a real screen reader (NVDA/VoiceOver); the fieldset/legend structure itself is asserted in the keyboard test');
  });
});
