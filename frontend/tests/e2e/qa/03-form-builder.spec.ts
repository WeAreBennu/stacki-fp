// Checklist section 3: Form builder (dev1) (#80, #83). The builder edits
// only the build sheet modules and flow (#181): there is no new-form page.

import { addField, clickSave, openBuilder } from './support/builder';
import { removeForms } from './support/cleanup';
import { createForm, formPath } from './support/data';
import { rest } from './support/db';
import { RUN_ID } from './support/env';
import { axeViolations, expect, test } from './support/fixtures';
import { SINGLE_STEP, TINY } from './support/schemas';

const created: string[] = [];
test.afterAll(async () => removeForms(created));

test.describe('3. Form builder (dev1) (#80, #83)', () => {
  test('Edit a module: add text, number, unit (length), select, radio group, required checkbox group ("Services Required"), a `showIf` field depending on the checkbox group, and a file field', async ({ as }) => {
    const id = await createForm(`${RUN_ID} module A`, TINY, 'module');
    created.push(id);
    const page = await as('dev1');
    await openBuilder(page, id);
    const fieldsBefore = TINY[0].fields.length;
    await addField(page, 0, { id: 'customer', label: 'Customer name', type: 'Text' });
    await addField(page, 0, { id: 'quantity', label: 'Quantity', type: 'Number' });
    await addField(page, 0, { id: 'thickness', label: 'Die thickness', type: 'Unit (Number + Unit)', units: [['Millimeters', 'mm', 1000], ['Microns', 'um', 1]] });
    await addField(page, 0, { id: 'package', label: 'Package', type: 'Dropdown', options: [['QFN', 'qfn'], ['BGA', 'bga']] });
    await addField(page, 0, { id: 'priority', label: 'Priority', type: 'Radio Buttons', options: [['Standard', 'standard'], ['Rush', 'rush']] });
    await addField(page, 0, { id: 'services', label: 'Services Required', type: 'Checkboxes', required: true, options: [['Dicing', 'dicing'], ['Assembly', 'assembly']] });
    await addField(page, 0, { id: 'drawing', label: 'Drawing', type: 'File Upload' });
    await page.getByRole('button', { name: 'Add Step' }).click();
    await addField(page, 1, { id: 'dicing_notes', label: 'Dicing notes', type: 'Text', showIf: { fieldLabel: 'Services Required', operator: 'contains', value: 'dicing' } });

    await clickSave(page);
    await expect(page.getByText('Form saved.')).toBeVisible();
    const [row] = await rest<any[]>(`form_schemas?id=eq.${id}`);
    const [step1, step2] = row.schema.steps;
    const added = step1.fields.slice(fieldsBefore);
    expect(added.map((f: any) => [f.id, f.type])).toEqual([
      ['customer', 'text'], ['quantity', 'number'], ['thickness', 'unit'], ['package', 'select'],
      ['priority', 'radio'], ['services', 'checkbox'], ['drawing', 'file'],
    ]);
    expect(added[5].validation.required).toBe(true);
    expect(added[5].options).toEqual([{ label: 'Dicing', value: 'dicing' }, { label: 'Assembly', value: 'assembly' }]);
    expect(step2.fields[0].showIf.rules).toEqual([{ field: `${step1.id}.services`, operator: 'contains', value: 'dicing' }]);
  });

  test('Reload the edit page - changes persisted', async ({ as }) => {
    const id = await createForm(`${RUN_ID} reload`, TINY, 'module');
    created.push(id);
    const page = await as('dev1');
    await openBuilder(page, id);
    await expect(page.getByLabel('Form Name')).toHaveValue(`${RUN_ID} reload`);
    await page.getByLabel('Description', { exact: true }).first().fill('changed by e2e');
    await clickSave(page);
    await expect(page.getByText('Form saved.')).toBeVisible();
    await page.reload();
    await expect(page.getByLabel('Description', { exact: true }).first()).toHaveValue('changed by e2e');
  });

  test('An ordinary form is neither listed nor editable in the builder (#181)', async ({ as }) => {
    const name = `${RUN_ID} ordinary form`;
    const id = await createForm(name, TINY);
    created.push(id);
    const page = await as('dev1');
    await page.goto('/dev/forms');
    await expect(page.getByRole('tab', { name: 'Modules' })).toBeVisible();
    await expect(page.getByText(name, { exact: true })).toHaveCount(0);
    await page.goto(await formPath(id, true));
    await expect(page).toHaveURL(/\/dev\/forms$/);
  });

  test('Preview on the build sheet card opens `/forms/build-sheet` (no 404)', async ({ as }) => {
    const page = await as('dev1');
    await page.goto('/dev/forms');
    const card = page.locator('div.rounded-lg').filter({ has: page.getByText('QP Build Sheet', { exact: true }) }).last();
    const [popup] = await Promise.all([page.waitForEvent('popup'), card.getByRole('button', { name: 'Preview' }).click()]);
    await expect(popup).toHaveURL(/\/forms\/build-sheet$/);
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

  // #102: the fill-out form has no axe WCAG 2.1 AA violations, apart from
  // colour contrast, which is tracked separately in #62.
  test('Keyboard: fill-out form with checkbox and radio groups passes an axe WCAG 2.1 AA scan (#102)', async ({ as }) => {
    const id = await createForm(`${RUN_ID} axe`, SINGLE_STEP);
    created.push(id);
    const page = await as('dev1');
    await page.goto(await formPath(id));
    await expect(page.getByRole('group', { name: /Services Required/ })).toBeVisible();
    expect((await axeViolations(page)).filter(v => !v.startsWith('color-contrast:'))).toEqual([]);
  });

  test('Screen reader (NVDA): group question is announced as the fieldset legend', async () => {
    test.skip(true, 'manual: needs a real screen reader (NVDA/VoiceOver); the fieldset/legend structure itself is asserted in the keyboard test');
  });
});
