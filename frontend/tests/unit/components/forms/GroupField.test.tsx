import { describe, it, expect } from 'vitest';
import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { GroupField } from '@/components/forms/GroupField';
import type { FormField, EvaluationContext } from '@/lib/forms/types';
import type { ToggleState } from '@/lib/forms/groupToggles';

const context: EvaluationContext = { formData: {}, currentStep: 0 };

const baseField = (overrides: Record<string, unknown> = {}) =>
  ({
    id: 'rows',
    type: 'group',
    label: 'Wafer rows',
    minRows: 1,
    maxRows: 3,
    children: [
      { id: 'lot', type: 'text', label: 'Lot', validation: { required: true } },
      {
        id: 'qty',
        type: 'number',
        label: 'Qty',
        showIf: [{ field: 'row.lot', operator: 'eq', value: 'SPECIAL' }],
      },
    ],
    ...overrides,
  }) as unknown as FormField;

function Harness({
  field,
  initial,
  initialToggles,
  rowErrors,
  error,
}: {
  field: FormField;
  initial?: unknown;
  initialToggles?: ToggleState;
  rowErrors?: Record<string, string>;
  error?: string;
}) {
  const [value, setValue] = useState<unknown>(initial);
  const [toggles, setToggles] = useState<ToggleState>(initialToggles ?? {});
  return (
    <>
      <GroupField
        field={field}
        value={value}
        onChange={setValue}
        toggleState={toggles}
        onToggleStateChange={setToggles}
        error={error}
        rowErrors={rowErrors}
        context={context}
      />
      <pre data-testid="value">{JSON.stringify(value ?? null)}</pre>
      <pre data-testid="toggles">{JSON.stringify(toggles)}</pre>
    </>
  );
}

const storedValue = () => JSON.parse(screen.getByTestId('value').textContent || 'null');
const storedToggles = () => JSON.parse(screen.getByTestId('toggles').textContent || 'null');

describe('GroupField rows', () => {
  it('starts with max(1, minRows) rows and labels each row with its position', () => {
    render(<Harness field={baseField({ minRows: 0 })} />);
    expect(screen.getByRole('group', { name: 'Wafer rows 1 of 1' })).toBeInTheDocument();
    expect(screen.getAllByRole('textbox', { name: /^Lot/ })).toHaveLength(1);
  });

  it('starts with minRows rows when minRows is greater than one', () => {
    render(<Harness field={baseField({ minRows: 2 })} />);
    expect(screen.getByRole('group', { name: 'Wafer rows 2 of 2' })).toBeInTheDocument();
  });

  it('restores drafted rows', () => {
    render(<Harness field={baseField()} initial={[{ lot: 'A' }, { lot: 'B' }]} />);
    const groups = screen.getAllByRole('group', { name: /Wafer rows \d of 2/ });
    expect(within(groups[0]).getByRole('textbox', { name: /^Lot/ })).toHaveValue('A');
    expect(within(groups[1]).getByRole('textbox', { name: /^Lot/ })).toHaveValue('B');
  });

  it('adds a row with the mouse, announces it, and moves focus to its first input', async () => {
    render(<Harness field={baseField()} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add another' }));
    expect(screen.getByRole('group', { name: 'Wafer rows 2 of 2' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Row 2 added');
    const second = screen.getAllByRole('group', { name: /Wafer rows \d of 2/ })[1];
    expect(within(second).getByRole('textbox', { name: /^Lot/ })).toHaveFocus();
  });

  it('adds a row with the keyboard alone', async () => {
    render(<Harness field={baseField()} />);
    screen.getByRole('button', { name: 'Add another' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(screen.getByRole('group', { name: 'Wafer rows 2 of 2' })).toBeInTheDocument();
  });

  it('disables Add another at maxRows', async () => {
    render(<Harness field={baseField({ maxRows: 2 })} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add another' }));
    expect(screen.getByRole('button', { name: 'Add another' })).toBeDisabled();
  });

  it('shows Remove only while more than minRows rows exist', async () => {
    render(<Harness field={baseField()} />);
    expect(screen.queryByRole('button', { name: 'Remove row 1' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Add another' }));
    expect(screen.getByRole('button', { name: 'Remove row 1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Remove row 2' })).toBeInTheDocument();
  });

  it('removes a row by mouse and by keyboard and announces it', async () => {
    render(<Harness field={baseField({ maxRows: 3 })} initial={[{ lot: 'A' }, { lot: 'B' }, { lot: 'C' }]} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove row 1' }));
    expect(storedValue()).toEqual([{ lot: 'B' }, { lot: 'C' }]);
    expect(screen.getByRole('status')).toHaveTextContent('Row 1 removed');
    screen.getByRole('button', { name: 'Remove row 2' }).focus();
    await userEvent.keyboard('{Enter}');
    expect(storedValue()).toEqual([{ lot: 'B' }]);
  });
});

describe('GroupField child fields', () => {
  it('evaluates a child showIf against that row only', () => {
    render(<Harness field={baseField()} initial={[{ lot: 'SPECIAL' }, { lot: 'x' }]} />);
    const groups = screen.getAllByRole('group', { name: /Wafer rows \d of 2/ });
    expect(within(groups[0]).getByRole('spinbutton', { name: 'Qty' })).toBeInTheDocument();
    expect(within(groups[1]).queryByRole('spinbutton', { name: 'Qty' })).not.toBeInTheDocument();
  });

  it('shows row errors next to the matching child input', () => {
    render(<Harness field={baseField()} initial={[{ lot: '' }]} rowErrors={{ '[0].lot': 'Lot is required' }} />);
    const input = screen.getByRole('textbox', { name: /Lot/ });
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Lot is required')).toBeInTheDocument();
  });

  it('shows a count error for the whole group', () => {
    render(<Harness field={baseField()} error="Wafer rows needs at least 2 rows" />);
    expect(screen.getByText('Wafer rows needs at least 2 rows')).toBeInTheDocument();
  });
});

describe('GroupField row toggles', () => {
  const shared = baseField({
    rowToggles: [{ id: 'same', label: 'Lot number is the same for all wafers', childId: 'lot', mode: 'shared' }],
  });
  const waive = baseField({
    rowToggles: [{ id: 'nolot', label: 'Waive wafer ID', childId: 'lot', mode: 'waive' }],
  });

  it('shows a shared child once above the rows and records the toggle', async () => {
    render(<Harness field={shared} initial={[{ lot: 'A' }, { lot: 'B' }]} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Lot number is the same for all wafers' }));
    expect(screen.getAllByRole('textbox', { name: /^Lot/ })).toHaveLength(1);
    expect(storedToggles()).toEqual({ same: true });
    await userEvent.clear(screen.getByRole('textbox', { name: /^Lot/ }));
    await userEvent.type(screen.getByRole('textbox', { name: /^Lot/ }), 'X');
    expect(storedValue()).toEqual([{ lot: 'X' }, { lot: 'X' }]);
  });

  it('reads a restored toggle back instead of deriving it from the rows', () => {
    render(<Harness field={shared} initial={[{ lot: 'A' }, { lot: 'B' }]} initialToggles={{ same: true }} />);
    expect(screen.getByRole('checkbox', { name: 'Lot number is the same for all wafers' })).toBeChecked();
    expect(screen.getAllByRole('textbox', { name: /^Lot/ })).toHaveLength(1);
  });

  it('hides a waived child in every row and records that it is waived', async () => {
    render(<Harness field={waive} initial={[{ lot: 'A' }]} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Waive wafer ID' }));
    expect(screen.queryByRole('textbox', { name: /^Lot/ })).not.toBeInTheDocument();
    expect(storedToggles()).toEqual({ nolot: true });
  });

  it('shows the waived child again when the toggle is unchecked', async () => {
    render(<Harness field={waive} initial={[{ lot: 'A' }]} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'Waive wafer ID' }));
    await userEvent.click(screen.getByRole('checkbox', { name: 'Waive wafer ID' }));
    expect(screen.getByRole('textbox', { name: /^Lot/ })).toHaveValue('A');
    expect(storedToggles()).toEqual({ nolot: false });
  });
});

describe('GroupField editing details', () => {
  it('changes only the edited row', async () => {
    render(<Harness field={baseField()} initial={[{ lot: 'A' }, { lot: 'B' }]} rowErrors={{ '[1].lot': 'Lot is required' }} />);
    const groups = screen.getAllByRole('group', { name: /Wafer rows \d of 2/ });
    await userEvent.clear(within(groups[1]).getByRole('textbox', { name: /^Lot/ }));
    expect(storedValue()).toEqual([{ lot: 'A' }, { lot: '' }]);
    expect(within(groups[0]).getByRole('textbox', { name: /^Lot/ })).not.toHaveAttribute('aria-invalid', 'true');
  });
});
