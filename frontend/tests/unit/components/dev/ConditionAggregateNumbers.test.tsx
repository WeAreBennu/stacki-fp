import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionAggregateFields } from '@/components/dev/ConditionAggregateFields';
import { evaluateGroupCondition } from '@/lib/forms/groupConditions';
import type { AvailableField } from '@/components/dev/conditionalLogicShared';
import type { GroupCondition } from '@/lib/forms/types';

// "eq" is strict, so a typed "6" must be stored as 6 to match a number
// column (or a column sum), which holds numbers.
const group: AvailableField = {
  stepId: 's1',
  stepTitle: 'Wafers',
  fieldId: 'rows',
  fieldLabel: 'Wafer rows',
  fieldType: 'group',
  children: [
    { id: 'qty', label: 'Quantity', fieldType: 'number' },
    { id: 'lot', label: 'Lot', fieldType: 'text' },
  ],
};

const typed = async (aggregate: GroupCondition['aggregate'], text: string) => {
  const onUpdate = vi.fn();
  const condition: GroupCondition = { field: 's1.rows', aggregate, operator: 'eq', value: '' };
  render(<ConditionAggregateFields condition={condition} group={group} onUpdate={onUpdate} />);
  await userEvent.type(screen.getByRole(aggregate.kind === 'sumOf' || aggregate.child === 'qty' ? 'spinbutton' : 'textbox', { name: 'Value' }), text);
  return onUpdate.mock.lastCall?.[0] as GroupCondition;
};

describe('row condition values', () => {
  it('stores a number for a number column, so eq matches the stored rows', async () => {
    const next = await typed({ kind: 'anyRow', child: 'qty' }, '6');
    expect(next.value).toBe(6);
    expect(evaluateGroupCondition(next, { formData: { s1: { rows: [{ qty: 6 }] } }, currentStep: 0 })).toBe(true);
  });

  it('stores a number for a column sum, even of a text column', async () => {
    expect((await typed({ kind: 'sumOf', child: 'lot' }, '3')).value).toBe(3);
  });

  it('stores an empty value as empty', async () => {
    const onUpdate = vi.fn();
    const condition: GroupCondition = { field: 's1.rows', aggregate: { kind: 'anyRow', child: 'qty' }, operator: 'eq', value: 4 };
    render(<ConditionAggregateFields condition={condition} group={group} onUpdate={onUpdate} />);
    await userEvent.clear(screen.getByRole('spinbutton', { name: 'Value' }));
    expect(onUpdate.mock.lastCall?.[0].value).toBe('');
  });

  it('keeps text for a text column', async () => {
    expect((await typed({ kind: 'anyRow', child: 'lot' }, '6')).value).toBe('6');
  });
});
