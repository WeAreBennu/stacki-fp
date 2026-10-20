import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionGroupEditor } from '@/components/dev/ConditionGroupEditor';
import type { AvailableField } from '@/components/dev/conditionalLogicShared';
import type { ConditionGroup } from '@/lib/forms/types';

const availableFields: AvailableField[] = [
  { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'service_type', fieldLabel: 'Service Type', fieldType: 'text' },
];

describe('ConditionGroupEditor', () => {
  it('renders one ConditionRow per rule in the group', () => {
    const group: ConditionGroup = {
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }],
    };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={vi.fn()} />);

    expect(screen.getByText('Condition 1')).toBeInTheDocument();
  });

  it('toggles the group logic between AND and OR', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = {
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }],
    };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'OR' }));

    expect(onChange).toHaveBeenCalledWith({ ...group, logic: 'OR' });
  });

  it('adds a rule via + Add Rule', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = { logic: 'AND', rules: [] };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: '+ Add Rule' }));

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: '' }],
    });
  });

  it('adds a nested group via + Add Group', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = { logic: 'AND', rules: [] };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: '+ Add Group' }));

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ logic: 'AND', rules: [] }],
    });
  });

  it('renders a nested group recursively and reports changes bubbling up', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = {
      logic: 'AND',
      rules: [
        { field: 'step_1.service_type', operator: 'eq', value: 'dicing' },
        { logic: 'OR', rules: [] },
      ],
    };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    const orButtons = screen.getAllByRole('button', { name: 'OR' });
    expect(orButtons.length).toBeGreaterThan(1);

    await user.click(screen.getByRole('button', { name: 'Delete group' }));

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }],
    });
  });

  it('deletes a rule when its ConditionRow reports a delete', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = {
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }],
    };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Delete condition 1' }));

    expect(onChange).toHaveBeenCalledWith({ logic: 'AND', rules: [] });
  });

  it('adds a rule for a single (boolean) checkbox field defaulting to eq', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const checkboxFields: AvailableField[] = [
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'wire_bonding', fieldLabel: 'Wire Bonding', fieldType: 'checkbox' },
    ];
    const group: ConditionGroup = { logic: 'AND', rules: [] };

    render(<ConditionGroupEditor group={group} availableFields={checkboxFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: '+ Add Rule' }));

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ field: 'step_1.wire_bonding', operator: 'eq', value: false }],
    });
  });

  it('adds a rule for a checkbox group field (with options) defaulting to in', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const checkboxGroupFields: AvailableField[] = [
      {
        stepId: 'step_1',
        stepTitle: 'Step 1',
        fieldId: 'extras',
        fieldLabel: 'Extras',
        fieldType: 'checkbox',
        options: [{ value: 'a', label: 'A' }],
      },
    ];
    const group: ConditionGroup = { logic: 'AND', rules: [] };

    render(<ConditionGroupEditor group={group} availableFields={checkboxGroupFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: '+ Add Rule' }));

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ field: 'step_1.extras', operator: 'in', value: '' }],
    });
  });

  it('adds a field condition via the quick-add panel', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = { logic: 'AND', rules: [] };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Service Type' }));

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: '' }],
    });
  });

  it('updates a rule in place while leaving sibling rules untouched', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = {
      logic: 'AND',
      rules: [
        { field: 'step_1.service_type', operator: 'eq', value: '' },
        { field: 'step_1.service_type', operator: 'eq', value: 'kept' },
      ],
    };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.type(screen.getAllByPlaceholderText('Enter value...')[0], 'x');

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [
        { field: 'step_1.service_type', operator: 'eq', value: 'x' },
        { field: 'step_1.service_type', operator: 'eq', value: 'kept' },
      ],
    });
  });

  it('switches back to AND via the AND button', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = {
      logic: 'OR',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }],
    };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'AND' }));

    expect(onChange).toHaveBeenCalledWith({ ...group, logic: 'AND' });
  });

  it('bubbles up a nested group toggling its own AND/OR logic', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = {
      logic: 'AND',
      rules: [{ logic: 'AND', rules: [] }],
    };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    const orButtons = screen.getAllByRole('button', { name: 'OR' });
    await user.click(orButtons[1]);

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ logic: 'OR', rules: [] }],
    });
  });

  it('adds a regex condition via the quick-add panel, targeting the first available field', async () => {
    const user = userEvent.setup();
    const onChange = vi.fn();
    const group: ConditionGroup = { logic: 'AND', rules: [] };

    render(<ConditionGroupEditor group={group} availableFields={availableFields} onChange={onChange} />);

    await user.click(screen.getByRole('button', { name: 'Numbers only' }));

    expect(onChange).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'regex', value: '^[0-9]+$' }],
    });
  });
});
