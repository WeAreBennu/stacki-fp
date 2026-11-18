import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { StepEditor } from '@/components/dev/StepEditor';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';

const rule: FieldRule = {
  id: 'street', field: 'street', operator: 'gte', right: { value: 45, unit: 'um' }, severity: 'error', message: 'Too narrow',
};
const step = (rules?: FieldRule[]): FormStep => ({
  id: 's1', title: 'Dicing', fields: [{ id: 'street', type: 'unit', label: 'Street width' }], rules,
});

function Harness({ initial, onChange }: { initial: FormStep; onChange: (s: FormStep) => void }) {
  const [current, setCurrent] = useState(initial);
  const update = (next: FormStep) => { setCurrent(next); onChange(next); };
  return (
    <StepEditor step={current} stepNumber={1} totalSteps={1} allSteps={[current]} onUpdate={update}
      onDelete={vi.fn()} onMoveUp={vi.fn()} onMoveDown={vi.fn()} />
  );
}

describe('StepRulesEditor in the step editor', () => {
  it('shows no rules section for a step without rules', () => {
    render(<Harness initial={step()} onChange={vi.fn()} />);
    expect(screen.queryByRole('region', { name: 'Rules' })).not.toBeInTheDocument();
  });

  it('lists a rule as a sentence and edits its severity and message', async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness initial={step([rule])} onChange={onChange} />);
    expect(screen.getByText('Street width must be at least 45 um')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'When it fails' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Warn only' }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ rules: [{ ...rule, severity: 'warning' }] }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: 'Wider please' } });
    expect(onChange.mock.lastCall?.[0].rules[0]).toMatchObject({ severity: 'warning', message: 'Wider please' });
    expect((await axe(container)).violations).toEqual([]);
  });

  it('deletes a rule, dropping the rules key with the last one', async () => {
    const onChange = vi.fn();
    render(<Harness initial={step([rule, { ...rule, id: 'other' }])} onChange={onChange} />);
    fireEvent.change(screen.getAllByRole('textbox', { name: 'Message' })[1], { target: { value: 'Second' } });
    expect(onChange.mock.lastCall?.[0].rules).toEqual([rule, { ...rule, id: 'other', message: 'Second' }]);
    await userEvent.click(screen.getByRole('button', { name: 'Delete rule other' }));
    expect(onChange.mock.lastCall?.[0].rules).toEqual([rule]);
    await userEvent.click(screen.getByRole('button', { name: 'Delete rule street' }));
    expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('rules', expect.anything());
    expect(screen.queryByRole('region', { name: 'Rules' })).not.toBeInTheDocument();
  });
});
