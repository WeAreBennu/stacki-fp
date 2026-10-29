// Page object for the developer form builder (/dev/forms/new, /edit).
// The steps panel is a labelled region; field cards have no accessible
// grouping, so a card is found by its "Field N" eyebrow (Card > CardContent
// > header > p), which also matches the child cards inside a group.

import type { Locator, Page } from '@playwright/test';
import { rest } from './db';
import { waitForHydration } from './fixtures';

export interface FieldSpec {
  id: string;
  label: string;
  type:
    | 'Text'
    | 'Number'
    | 'Unit (Number + Unit)'
    | 'Dropdown'
    | 'Radio Buttons'
    | 'Checkboxes'
    | 'File Upload'
    | 'Repeatable Rows (Group)';
  required?: boolean;
  options?: [label: string, value: string][];
  units?: [label: string, value: string, factor: number][];
  // Quick-add a showIf rule on this earlier field, with operator and value.
  showIf?: { fieldLabel: string; operator: string; value: string };
}

export const builderPanel = (page: Page) => page.getByRole('region', { name: 'Steps' });
export const fieldCardsIn = (scope: Locator) =>
  scope.locator('div.rounded-lg').filter({ has: scope.page().locator(':scope > div > div > p', { hasText: /^Field \d+$/ }) });
const fieldCards = (page: Page) => fieldCardsIn(builderPanel(page));

const escape = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Option labels changed case in the QP restyle ("Radio buttons"), so match exactly but case-insensitively.
const optionName = (text: string) => new RegExp(`^${escape(text)}$`, 'i');

async function pick(page: Page, combobox: Locator, option: string) {
  await combobox.click();
  await page.getByRole('option', { name: optionName(option) }).click();
}

async function fillRows(card: Locator, noun: 'Option' | 'Unit', rows: (string | number)[][]) {
  const columns = noun === 'Option' ? ['Label', 'Value'] : ['Label', 'Value', 'Factor'];
  for (const [i, row] of rows.entries()) {
    await card.getByRole('button', { name: `Add ${noun}` }).click();
    for (const [c, value] of row.entries()) {
      await card.getByLabel(`${columns[c]} for row ${i + 1}`).fill(String(value));
    }
  }
}

export async function addField(page: Page, stepIndex: number, spec: FieldSpec): Promise<void> {
  await builderPanel(page).getByRole('button', { name: 'Add Field' }).nth(stepIndex).click();
  const card = fieldCards(page).last();
  await card.getByPlaceholder('Field Label').fill(spec.label);
  await card.getByPlaceholder('field_id').fill(spec.id);
  await pick(page, card.getByRole('combobox').first(), spec.type);
  if (spec.required) await card.getByRole('checkbox', { name: 'Required field' }).check();
  if (spec.options) await fillRows(card, 'Option', spec.options);
  if (spec.units) await fillRows(card, 'Unit', spec.units);
  if (spec.showIf) {
    await card.getByRole('button', { name: spec.showIf.fieldLabel, exact: true }).click();
    await pick(page, card.getByRole('combobox', { name: 'Condition' }), spec.showIf.operator);
    // A field with options takes its value from a select, others from a text box.
    const valueSelect = card.getByRole('combobox', { name: 'Value' });
    if (await valueSelect.count()) {
      await pick(page, valueSelect, spec.showIf.value);
    } else {
      await card.getByRole('textbox', { name: 'Value' }).fill(spec.showIf.value);
    }
  }
}

export async function startForm(page: Page, name: string): Promise<void> {
  await page.goto('/dev/forms/new');
  await waitForHydration(page);
  await page.getByLabel('Form Name').fill(name);
}

// Saves and, for a new form, waits for the redirect to its edit URL.
export async function clickSave(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Save Form' }).click();
}

// The edit URL carries the slug, never the id (#111); returns the row id.
export async function saveForm(page: Page): Promise<string> {
  await clickSave(page);
  await page.waitForURL(/\/dev\/forms\/[a-z0-9-]+\/edit$/);
  const slug = page.url().match(/forms\/([a-z0-9-]+)\/edit/)![1];
  const [row] = await rest<{ id: string }[]>(`form_schemas?slug=eq.${slug}&select=id`);
  return row.id;
}
