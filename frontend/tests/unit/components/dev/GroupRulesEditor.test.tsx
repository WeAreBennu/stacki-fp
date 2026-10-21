import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { GroupEditor } from '@/components/dev/GroupEditor';
import type { FormField, FormStep } from '@/lib/forms/types';

const group = (overrides: Partial<FormField> = {}): FormField => ({
  id: 'rows',
  type: 'group',
  label: 'Seal lots',
  minRows: 1,
  maxRows: 25,
  children: [
    { id: 'lot', type: 'text', label: 'Lot' },
    { id: 'qty', type: 'number', label: 'Quantity' },
    { id: 'qty2', type: 'number', label: 'Spare quantity' },
    {
      id: 'grade',
      type: 'select',
      label: 'Grade',
      options: [
        { value: 'a', label: 'Grade A' },
        { value: 'b', label: 'Grade B' },
      ],
    },
  ],
  ...overrides,
});

const stepWith = (fields: FormField[]): FormStep[] => [{ id: 's1', title: 'Step', fields }];
const total: FormField = { id: 'total', type: 'number', label: 'Total quantity' };
const other: FormField = { id: 'spare', type: 'number', label: 'Spare total' };

function Harness({ initial, steps, onChange }: { initial: FormField; steps: FormStep[]; onChange: (f: FormField) => void }) {
  const [field, setField] = useState(initial);
  return (
    <GroupEditor
      field={field}
      allSteps={steps}
      currentStepId="s1"
      onUpdate={(next) => {
        setField(next);
        onChange(next);
      }}
    />
  );
}

const last = (fn: ReturnType<typeof vi.fn>) => fn.mock.calls[fn.mock.calls.length - 1][0] as FormField;
const choose = async (name: string, option: string, scope: HTMLElement = document.body) => {
  await userEvent.click(within(scope).getByRole('combobox', { name }));
  await userEvent.click(await screen.findByRole('option', { name: option }));
};

describe('group sumOf editor', () => {
  it('turns a column total on, picks the column and the field, and turns it off', async () => {
    const onChange = vi.fn();
    render(<Harness initial={group()} steps={stepWith([total, other, group()])} onChange={onChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'A column must add up to a field' }));
    expect(last(onChange).validation?.sumOf).toEqual({ child: 'qty', equalsField: 'total' });
    expect(screen.getByRole('combobox', { name: 'Column to add up' })).toHaveTextContent('Quantity');
    await choose('Column to add up', 'Spare quantity');
    await choose('Must equal field', 'Spare total');
    expect(last(onChange).validation?.sumOf).toEqual({ child: 'qty2', equalsField: 'spare' });
    await userEvent.click(screen.getByRole('checkbox', { name: 'A column must add up to a field' }));
    expect(last(onChange).validation).toEqual({});
  });

  it('is disabled with a hint when the step has no number field', () => {
    render(<Harness initial={group()} steps={stepWith([group()])} onChange={vi.fn()} />);
    const box = screen.getByRole('checkbox', { name: 'A column must add up to a field' });
    expect(box).toHaveAttribute('aria-disabled', 'true');
    expect(box).toHaveAccessibleDescription('Needs a number child field and a number field in this step.');
  });

  it('keeps other validation settings when changing the total', async () => {
    const onChange = vi.fn();
    const initial = group({ validation: { required: true } });
    render(<Harness initial={initial} steps={stepWith([total])} onChange={onChange} />);
    await userEvent.click(screen.getByRole('checkbox', { name: 'A column must add up to a field' }));
    expect(last(onChange).validation).toEqual({ required: true, sumOf: { child: 'qty', equalsField: 'total' } });
  });

  it('falls back to no steps', () => {
    render(<GroupEditor field={group()} allSteps={[]} currentStepId="none" onUpdate={vi.fn()} />);
    expect(screen.getByRole('checkbox', { name: 'A column must add up to a field' })).toHaveAttribute('aria-disabled', 'true');
  });
});

describe('group row rule editor', () => {
  it('adds a rule on the first column', async () => {
    const onChange = vi.fn();
    render(<Harness initial={group()} steps={stepWith([total])} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add row rule' }));
    expect(last(onChange).validation?.rows).toEqual([{ aggregate: { kind: 'anyRow', child: 'lot' }, operator: 'eq', value: '' }]);
    expect(screen.getByRole('group', { name: 'Row rule 1' })).toBeInTheDocument();
  });

  it('changes the rows to check, the column and the condition of a rule', async () => {
    const onChange = vi.fn();
    const initial = group({ validation: { rows: [{ aggregate: { kind: 'anyRow', child: 'lot' }, operator: 'eq', value: '' }] } });
    render(<Harness initial={initial} steps={stepWith([total])} onChange={onChange} />);

    const rule = screen.getByRole('group', { name: 'Row rule 1' });
    await choose('Rows to check', 'Every row matches', rule);
    await choose('Column', 'Quantity', rule);
    await choose('Condition', 'is greater than', rule);
    expect(last(onChange).validation?.rows).toEqual([{ aggregate: { kind: 'allRows', child: 'qty' }, operator: 'gt', value: '' }]);
  });

  it('types a number value and an error message into a rule', async () => {
    const onChange = vi.fn();
    const initial = group({ validation: { rows: [{ aggregate: { kind: 'allRows', child: 'qty' }, operator: 'gt', value: '' }] } });
    render(<Harness initial={initial} steps={stepWith([total])} onChange={onChange} />);

    const rule = screen.getByRole('group', { name: 'Row rule 1' });
    await userEvent.type(within(rule).getByRole('spinbutton', { name: 'Value' }), '5');
    await userEvent.type(within(rule).getByRole('textbox', { name: 'Error message' }), 'Too few');
    expect(last(onChange).validation?.rows).toEqual([
      { aggregate: { kind: 'allRows', child: 'qty' }, operator: 'gt', value: 5, message: 'Too few' },
    ]);
  });

  it('clears a rule value and message, then removes the rule', async () => {
    const onChange = vi.fn();
    const initial = group({
      validation: { rows: [{ aggregate: { kind: 'allRows', child: 'qty' }, operator: 'gt', value: 5, message: 'Too few' }] },
    });
    render(<Harness initial={initial} steps={stepWith([total])} onChange={onChange} />);
    const rule = screen.getByRole('group', { name: 'Row rule 1' });

    await userEvent.clear(within(rule).getByRole('spinbutton', { name: 'Value' }));
    await userEvent.clear(within(rule).getByRole('textbox', { name: 'Error message' }));
    expect(last(onChange).validation?.rows).toEqual([{ aggregate: { kind: 'allRows', child: 'qty' }, operator: 'gt', value: '' }]);

    await userEvent.click(within(rule).getByRole('button', { name: 'Remove row rule 1' }));
    expect(last(onChange).validation).toEqual({});
  });

  it('offers the options of a select column as values', async () => {
    const onChange = vi.fn();
    const initial = group({ validation: { rows: [{ aggregate: { kind: 'anyRow', child: 'grade' }, operator: 'eq', value: '' }] } });
    render(<Harness initial={initial} steps={stepWith([])} onChange={onChange} />);
    await choose('Value', 'Grade B');
    expect(last(onChange).validation?.rows?.[0].value).toBe('b');
  });

  it('edits one rule of several, and a stale column falls back to the first one', async () => {
    const onChange = vi.fn();
    const initial = group({
      validation: {
        rows: [
          { aggregate: { kind: 'anyRow', child: 'gone' }, operator: 'eq', value: 'x' },
          { aggregate: { kind: 'anyRow', child: 'lot' }, operator: 'eq', value: '' },
        ],
      },
    });
    render(<Harness initial={initial} steps={stepWith([])} onChange={onChange} />);
    const first = screen.getByRole('group', { name: 'Row rule 1' });
    expect(within(first).getByRole('combobox', { name: 'Column' })).toHaveTextContent('Lot');
    await userEvent.type(within(screen.getByRole('group', { name: 'Row rule 2' })).getByRole('textbox', { name: 'Value' }), 'A');
    expect(last(onChange).validation?.rows?.map((r) => r.value)).toEqual(['x', 'A']);
  });

  it('cannot add a rule when no column can be compared, but keeps saved rules editable', async () => {
    const onChange = vi.fn();
    const files = group({
      children: [{ id: 'doc', type: 'file', label: 'Document' }],
      validation: { rows: [{ aggregate: { kind: 'anyRow', child: 'doc' }, operator: 'eq', value: '' }] },
    });
    render(<Harness initial={files} steps={stepWith([])} onChange={onChange} />);
    expect(screen.getByRole('button', { name: 'Add row rule' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Remove row rule 1' }));
    expect(last(onChange).validation).toEqual({});
  });

  it('shows no rules for a group without children', () => {
    const empty = group({
      children: [],
      validation: { rows: [{ aggregate: { kind: 'anyRow', child: 'x' }, operator: 'eq', value: '' }] },
    });
    render(<Harness initial={empty} steps={stepWith([])} onChange={vi.fn()} />);
    expect(screen.queryByRole('group', { name: 'Row rule 1' })).not.toBeInTheDocument();
  });

  it('has no axe violations with a rule and a total', async () => {
    const initial = group({
      validation: {
        sumOf: { child: 'qty', equalsField: 'total' },
        rows: [{ aggregate: { kind: 'anyRow', child: 'lot' }, operator: 'eq', value: '' }],
      },
    });
    const { container } = render(<Harness initial={initial} steps={stepWith([total])} onChange={vi.fn()} />);
    expect((await axe(container)).violations).toEqual([]);
  });
});
