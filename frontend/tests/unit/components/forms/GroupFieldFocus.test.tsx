import { describe, it, expect } from 'vitest';
import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { GroupField } from '@/components/forms/GroupField';
import type { FormField } from '@/lib/forms/types';
import type { ToggleState } from '@/lib/forms/groupToggles';

const field = (overrides: Record<string, unknown> = {}) =>
  ({
    id: 'rows',
    type: 'group',
    label: 'Wafer rows',
    maxRows: 5,
    children: [
      { id: 'note', type: 'text', label: 'Note', showIf: [{ field: 'row.lot', operator: 'eq', value: 'X' }] },
      { id: 'lot', type: 'text', label: 'Lot' },
    ],
    ...overrides,
  }) as unknown as FormField;

function Harness({ f, initial, error }: { f: FormField; initial?: unknown; error?: string }) {
  const [value, setValue] = useState<unknown>(initial);
  const [toggles, setToggles] = useState<ToggleState>({});
  return (
    <>
      <GroupField
        field={f}
        value={value}
        onChange={setValue}
        toggleState={toggles}
        onToggleStateChange={setToggles}
        error={error}
        context={{ formData: {}, currentStep: 0 }}
      />
      <pre data-testid="value">{JSON.stringify(value ?? null)}</pre>
    </>
  );
}

const stored = () => JSON.parse(screen.getByTestId('value').textContent || 'null');
const rowGroups = () => screen.getAllByRole('group', { name: /^Wafer rows \d of \d$/ });

describe('GroupField focus', () => {
  it('focuses the first shown input of a new row when the first child is hidden', async () => {
    render(<Harness f={field()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add another' }));
    expect(within(rowGroups()[1]).getByRole('textbox', { name: 'Lot' })).toHaveFocus();
  });

  it('moves focus to the row that takes the place of a removed row', async () => {
    render(<Harness f={field()} initial={[{ lot: 'A' }, { lot: 'B' }, { lot: 'C' }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 2' }));
    expect(stored()).toEqual([{ lot: 'A' }, { lot: 'C' }]);
    expect(within(rowGroups()[1]).getByRole('textbox', { name: 'Lot' })).toHaveValue('C');
    expect(within(rowGroups()[1]).getByRole('textbox', { name: 'Lot' })).toHaveFocus();
  });

  it('moves focus to the new last row when the last row is removed', async () => {
    render(<Harness f={field()} initial={[{ lot: 'A' }, { lot: 'B' }]} />);
    screen.getByRole('button', { name: 'Remove row 2' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(within(rowGroups()[0]).getByRole('textbox', { name: 'Lot' })).toHaveFocus();
  });

  it('falls back to Add another when a row has nothing to focus', async () => {
    const f = field({ minRows: 1, children: [{ id: 'note', type: 'text', label: 'Note', showIf: [{ field: 'row.x', operator: 'eq', value: 1 }] }] });
    render(<Harness f={f} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add another' }));
    expect(screen.getByRole('button', { name: 'Remove row 2' })).toHaveFocus();
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 2' }));
    expect(screen.getByRole('button', { name: 'Add another' })).toHaveFocus();
  });
});

describe('GroupField shared toggle and errors', () => {
  it('copies the first value to every row when same for all is checked', async () => {
    const f = field({ rowToggles: [{ id: 'same', label: 'Same lot for all', childId: 'lot', mode: 'shared' }] });
    render(<Harness f={f} initial={[{ lot: '' }, { lot: 'B' }, { lot: 'C' }]} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Same lot for all' }));
    expect(stored()).toEqual([{ lot: 'B' }, { lot: 'B' }, { lot: 'B' }]);
    expect(screen.getByRole('textbox', { name: 'Lot' })).toHaveValue('B');
  });

  it('describes the group with its error', () => {
    render(<Harness f={field()} error="Wafer rows needs at least 2 rows" />);
    expect(screen.getByRole('group', { name: 'Wafer rows' })).toHaveAccessibleDescription('Wafer rows needs at least 2 rows');
  });
});
