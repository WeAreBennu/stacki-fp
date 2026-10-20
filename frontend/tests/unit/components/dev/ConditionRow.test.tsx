import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ConditionRow } from '@/components/dev/ConditionRow';
import type { AvailableField } from '@/components/dev/conditionalLogicShared';
import type { FieldCondition } from '@/lib/forms/types';

const availableFields: AvailableField[] = [
  { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'service_type', fieldLabel: 'Service Type', fieldType: 'text' },
];

const condition: FieldCondition = { field: 'step_1.service_type', operator: 'eq', value: 'dicing' };

describe('ConditionRow', () => {
  it('lists the available field in the field dropdown and pre-fills the current value', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();

    render(
      <ConditionRow
        index={0}
        condition={condition}
        availableFields={availableFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await user.click(screen.getAllByRole('combobox')[0]);

    expect(screen.getByText('Service Type')).toBeInTheDocument();
    expect(screen.getByDisplayValue('dicing')).toBeInTheDocument();
  });

  it('calls onDelete when the delete button is clicked', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const onDelete = vi.fn();
    const user = userEvent.setup();

    render(
      <ConditionRow
        index={0}
        condition={condition}
        availableFields={availableFields}
        onUpdate={vi.fn()}
        onDelete={onDelete}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Delete condition 1' }));

    expect(onDelete).toHaveBeenCalled();
  });

  it('shows a dropdown of options for eq when the field has predefined options', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const fieldsWithOptions: AvailableField[] = [
      {
        stepId: 'step_1',
        stepTitle: 'Step 1',
        fieldId: 'service_type',
        fieldLabel: 'Service Type',
        fieldType: 'select',
        options: [{ value: 'dicing', label: 'Dicing' }],
      },
    ];

    render(
      <ConditionRow
        index={0}
        condition={condition}
        availableFields={fieldsWithOptions}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await user.click(screen.getAllByRole('combobox')[2]);

    expect(screen.getByText('Dicing')).toBeInTheDocument();
  });

  it('renders a monospace regex-style input when the operator is regex', () => {
    const regexCondition: FieldCondition = { field: 'step_1.service_type', operator: 'regex', value: '^d' };

    render(
      <ConditionRow
        index={0}
        condition={regexCondition}
        availableFields={availableFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getByPlaceholderText('e.g., ^[A-Z0-9]+$')).toBeInTheDocument();
  });

  it('resets the operator and value when the field selection changes to one without a compatible operator', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const numberCondition: FieldCondition = { field: 'step_1.age', operator: 'gt', value: '18' };
    const fields: AvailableField[] = [
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'age', fieldLabel: 'Age', fieldType: 'number' },
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'name', fieldLabel: 'Name', fieldType: 'text' },
    ];

    render(
      <ConditionRow index={0} condition={numberCondition} availableFields={fields} onUpdate={onUpdate} onDelete={vi.fn()} />
    );

    await user.click(screen.getAllByRole('combobox')[0]);
    await user.click(screen.getByText('Name'));

    expect(onUpdate).toHaveBeenCalledWith({ field: 'step_1.name', operator: 'eq', value: '' });
  });

  it('resets the value to false when switching to a single (boolean) checkbox field', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const textCondition: FieldCondition = { field: 'step_1.name', operator: 'eq', value: 'Rush' };
    const fields: AvailableField[] = [
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'name', fieldLabel: 'Name', fieldType: 'text' },
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'wire_bonding', fieldLabel: 'Wire Bonding', fieldType: 'checkbox' },
    ];

    render(
      <ConditionRow index={0} condition={textCondition} availableFields={fields} onUpdate={onUpdate} onDelete={vi.fn()} />
    );

    await user.click(screen.getAllByRole('combobox')[0]);
    await user.click(screen.getByText('Wire Bonding'));

    expect(onUpdate).toHaveBeenCalledWith({ field: 'step_1.wire_bonding', operator: 'eq', value: false });
  });

  it('keeps the current operator when the new field still supports it', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const eqCondition: FieldCondition = { field: 'step_1.age', operator: 'eq', value: '18' };
    const fields: AvailableField[] = [
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'age', fieldLabel: 'Age', fieldType: 'number' },
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'name', fieldLabel: 'Name', fieldType: 'text' },
    ];

    render(
      <ConditionRow index={0} condition={eqCondition} availableFields={fields} onUpdate={onUpdate} onDelete={vi.fn()} />
    );

    await user.click(screen.getAllByRole('combobox')[0]);
    await user.click(screen.getByText('Name'));

    expect(onUpdate).toHaveBeenCalledWith({ field: 'step_1.name', operator: 'eq', value: '' });
  });

  it('falls back to the full operator list when the condition references an unknown field', () => {
    const orphanCondition: FieldCondition = { field: 'step_9.missing', operator: 'eq', value: '' };

    render(
      <ConditionRow
        index={0}
        condition={orphanCondition}
        availableFields={availableFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.getAllByRole('combobox')[1]).toBeInTheDocument();
  });

  it('changes the operator via the Condition dropdown', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onUpdate = vi.fn();

    render(
      <ConditionRow index={0} condition={condition} availableFields={availableFields} onUpdate={onUpdate} onDelete={vi.fn()} />
    );

    await user.click(screen.getAllByRole('combobox')[1]);
    await user.click(screen.getByText('is not equal to'));

    expect(onUpdate).toHaveBeenCalledWith({ ...condition, operator: 'neq', value: '' });
  });

  it('selects a value from the dropdown when the field has predefined options', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const fieldsWithOptions: AvailableField[] = [
      {
        stepId: 'step_1',
        stepTitle: 'Step 1',
        fieldId: 'service_type',
        fieldLabel: 'Service Type',
        fieldType: 'select',
        options: [{ value: 'dicing', label: 'Dicing' }],
      },
    ];

    render(
      <ConditionRow index={0} condition={condition} availableFields={fieldsWithOptions} onUpdate={onUpdate} onDelete={vi.fn()} />
    );

    await user.click(screen.getAllByRole('combobox')[2]);
    await user.click(screen.getByText('Dicing'));

    expect(onUpdate).toHaveBeenCalledWith({ ...condition, value: 'dicing' });
  });

  it('types a free-text value and reports it via onUpdate', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const blankCondition: FieldCondition = { field: 'step_1.service_type', operator: 'eq', value: '' };

    render(
      <ConditionRow index={0} condition={blankCondition} availableFields={availableFields} onUpdate={onUpdate} onDelete={vi.fn()} />
    );

    await user.type(screen.getByPlaceholderText('Enter value...'), 'x');

    expect(onUpdate).toHaveBeenCalledWith({ ...blankCondition, value: 'x' });
  });
});

describe('ConditionRow invalid operator handling', () => {
  it('flags a loaded checkbox group condition saved with an eq operator', () => {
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
    const invalidCondition: FieldCondition = { field: 'step_1.extras', operator: 'eq', value: 'x' };

    render(
      <ConditionRow
        index={0}
        condition={invalidCondition}
        availableFields={checkboxGroupFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const notice = screen.getByText(/not valid for this field type/i);
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveAttribute('aria-live', 'polite');
  });

  it('does not flag a condition whose operator is valid for its field type', () => {
    render(
      <ConditionRow
        index={0}
        condition={condition}
        availableFields={availableFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.queryByText(/not valid for this field type/i)).not.toBeInTheDocument();
  });

  it('flags a boolean checkbox condition saved with a legacy string value', () => {
    const booleanCheckboxFields: AvailableField[] = [
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'wire_bonding', fieldLabel: 'Wire Bonding', fieldType: 'checkbox' },
    ];
    const legacyCondition: FieldCondition = { field: 'step_1.wire_bonding', operator: 'eq', value: 'true' };

    render(
      <ConditionRow
        index={0}
        condition={legacyCondition}
        availableFields={booleanCheckboxFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    const notice = screen.getByText(/saved value needs to be reselected/i);
    expect(notice).toBeInTheDocument();
    expect(notice).toHaveAttribute('aria-live', 'polite');
  });

  it('does not flag a boolean checkbox condition saved with a real boolean value', () => {
    const booleanCheckboxFields: AvailableField[] = [
      { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'wire_bonding', fieldLabel: 'Wire Bonding', fieldType: 'checkbox' },
    ];
    const validCondition: FieldCondition = { field: 'step_1.wire_bonding', operator: 'eq', value: true };

    render(
      <ConditionRow
        index={0}
        condition={validCondition}
        availableFields={booleanCheckboxFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    expect(screen.queryByText(/saved value needs to be reselected/i)).not.toBeInTheDocument();
  });
});

describe('ConditionRow boolean checkbox handling', () => {
  const booleanCheckboxFields: AvailableField[] = [
    { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'wire_bonding', fieldLabel: 'Wire Bonding', fieldType: 'checkbox' },
  ];

  it('only offers is-equal-to and is-not-equal-to for a single checkbox field', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const booleanCondition: FieldCondition = { field: 'step_1.wire_bonding', operator: 'eq', value: true };

    render(
      <ConditionRow
        index={0}
        condition={booleanCondition}
        availableFields={booleanCheckboxFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );

    await user.click(screen.getAllByRole('combobox')[1]);

    expect(screen.getByText('is equal to')).toBeInTheDocument();
    expect(screen.getByText('is not equal to')).toBeInTheDocument();
    expect(screen.queryByText('is any of')).not.toBeInTheDocument();
    expect(screen.queryByText('contains')).not.toBeInTheDocument();
  });

  it('offers a True/False value picker and reports a boolean, not a string', async () => {
    const { default: userEvent } = await import('@testing-library/user-event');
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const booleanCondition: FieldCondition = { field: 'step_1.wire_bonding', operator: 'eq', value: true };

    render(
      <ConditionRow
        index={0}
        condition={booleanCondition}
        availableFields={booleanCheckboxFields}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
      />
    );

    await user.click(screen.getByRole('combobox', { name: 'Value' }));
    await user.click(screen.getByText('False'));

    expect(onUpdate).toHaveBeenCalledWith({ ...booleanCondition, value: false });
  });
});

describe('ConditionRow accessible names', () => {
  it('names the field, condition and value controls', () => {
    render(
      <ConditionRow
        index={0}
        condition={condition}
        availableFields={availableFields}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
      />
    );
    expect(screen.getByRole('combobox', { name: 'Field' })).toBeInTheDocument();
    expect(screen.getByRole('combobox', { name: 'Condition' })).toBeInTheDocument();
    expect(screen.getByRole('textbox', { name: 'Value' })).toBeInTheDocument();
  });
});
