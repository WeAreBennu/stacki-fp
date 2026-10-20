import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { GroupEditor } from '@/components/dev/GroupEditor';
import type { FormField, FormStep } from '@/lib/forms/types';

const group: FormField = {
  id: 'rows',
  type: 'group',
  label: 'Wafer rows',
  minRows: 1,
  maxRows: 25,
  children: [{ id: 'lot', type: 'text', label: 'Lot' }],
  rowToggles: [],
};

const steps: FormStep[] = [{ id: 's1', title: 'Step', fields: [] }];

function Harness({ initial = group, onChange = vi.fn() }: { initial?: FormField; onChange?: (f: FormField) => void }) {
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

describe('GroupEditor row limits', () => {
  it('labels the minimum and maximum row inputs and caps the maximum at 25', () => {
    render(<Harness />);
    expect(screen.getByRole('spinbutton', { name: 'Minimum rows' })).toHaveValue(1);
    expect(screen.getByRole('spinbutton', { name: 'Maximum rows' })).toHaveAttribute('max', '25');
  });

  it('updates the maximum rows when typed', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const max = screen.getByRole('spinbutton', { name: 'Maximum rows' });
    await userEvent.clear(max);
    await userEvent.type(max, '10');
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ maxRows: 10 }));
  });
});

describe('GroupEditor child fields', () => {
  it('lists the existing child fields', () => {
    render(<Harness />);
    expect(screen.getByDisplayValue('Lot')).toBeInTheDocument();
  });

  it('adds a child field with a unique id and no nested group option', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add child field' }));
    const updated = onChange.mock.lastCall?.[0] as FormField;
    expect(updated.children).toHaveLength(2);
    expect(updated.children?.[1].id).toBe('new_child_field');
    expect(updated.children?.[1].type).toBe('text');
  });

  it('keeps focus in a new child label while its auto id follows each keystroke', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add child field' }));
    const label = screen.getByDisplayValue('New child field');
    await userEvent.clear(label);
    await userEvent.type(label, 'Wafer ID');
    expect(screen.getByDisplayValue('Wafer ID')).toHaveFocus();
    expect((onChange.mock.lastCall?.[0] as FormField).children?.[1].id).toBe('wafer_id');
  });

  it('removes a child field', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect((onChange.mock.lastCall?.[0] as FormField).children).toEqual([]);
  });
});

describe('GroupEditor row toggles', () => {
  it('adds a shared toggle on the first child by default and edits its label', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add row toggle' }));
    const added = onChange.mock.lastCall?.[0] as FormField;
    expect(added.rowToggles).toEqual([{ id: 'toggle_1', label: 'Toggle 1', childId: 'lot', mode: 'shared' }]);

    const label = screen.getByRole('textbox', { name: 'Toggle label' });
    await userEvent.clear(label);
    await userEvent.type(label, 'Same lot');
    expect((onChange.mock.lastCall?.[0] as FormField).rowToggles?.[0].label).toBe('Same lot');
  });

  it('shows the mode of each toggle as a labelled control', async () => {
    render(<Harness initial={{ ...group, rowToggles: [{ id: 't', label: 'Waive', childId: 'lot', mode: 'waive' }] }} />);
    expect(screen.getByRole('combobox', { name: 'Toggle mode' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Toggle child' })).toBeInTheDocument();
  });

  it('removes a toggle', async () => {
    const onChange = vi.fn();
    render(<Harness initial={{ ...group, rowToggles: [{ id: 't', label: 'Waive', childId: 'lot', mode: 'waive' }] }} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Remove toggle 1' }));
    expect((onChange.mock.lastCall?.[0] as FormField).rowToggles).toEqual([]);
  });
});
