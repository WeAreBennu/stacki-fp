import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionRow } from '@/components/dev/ConditionRow';
import type { AvailableField } from '@/components/dev/conditionalLogicShared';
import type { GroupCondition } from '@/lib/forms/types';

const groupField: AvailableField = {
  stepId: 's1',
  stepTitle: 'Wafers',
  fieldId: 'rows',
  fieldLabel: 'Wafer rows',
  fieldType: 'group',
  children: [{ id: 'qty', label: 'Quantity', fieldType: 'number' }],
};

const sumCondition: GroupCondition = {
  field: 's1.rows',
  aggregate: { kind: 'sumOf', child: 'qty' },
  operator: 'gt',
  value: 5,
};

describe('ConditionRow for a group field', () => {
  it('shows the rule and the column for a group condition', () => {
    render(
      <ConditionRow index={0} condition={sumCondition} availableFields={[groupField]} onUpdate={vi.fn()} onDelete={vi.fn()} />
    );
    expect(screen.getByRole('combobox', { name: 'Rule' })).toHaveTextContent('Sum of column');
    expect(screen.getByRole('combobox', { name: 'Column' })).toHaveTextContent('Quantity');
  });

  it('switches the rule and keeps the column', async () => {
    const onUpdate = vi.fn();
    render(
      <ConditionRow index={0} condition={sumCondition} availableFields={[groupField]} onUpdate={onUpdate} onDelete={vi.fn()} />
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Rule' }));
    await userEvent.click(screen.getByRole('option', { name: 'Any row matches' }));
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ aggregate: { kind: 'anyRow', child: 'qty' } })
    );
  });

  it('starts a group condition on the first column when a group field is picked', async () => {
    const onUpdate = vi.fn();
    const plain = { field: 's1.other', operator: 'eq', value: '' } as const;
    render(
      <ConditionRow
        index={0}
        condition={plain}
        availableFields={[{ stepId: 's1', stepTitle: 'W', fieldId: 'other', fieldLabel: 'Other', fieldType: 'text' }, groupField]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
      />
    );
    await userEvent.click(screen.getByRole('combobox', { name: 'Field' }));
    await userEvent.click(screen.getByRole('option', { name: /Wafer rows/ }));
    expect(onUpdate).toHaveBeenLastCalledWith(
      expect.objectContaining({ field: 's1.rows', aggregate: { kind: 'anyRow', child: 'qty' } })
    );
  });
});
