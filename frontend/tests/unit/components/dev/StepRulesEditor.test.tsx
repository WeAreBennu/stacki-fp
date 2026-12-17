import { describe, it, expect, vi } from 'vitest';
import { useState } from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { StepEditor } from '@/components/dev/StepEditor';
import { StepRulesEditor } from '@/components/dev/StepRulesEditor';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';

const constantRule: FieldRule = {
  id: 'street',
  field: 'street',
  operator: 'gte',
  right: { value: 45, unit: 'um' },
  severity: 'error',
  message: 'Too narrow',
};

const step = (rules?: FieldRule[], fields: FormStep['fields'] = [{ id: 'street', type: 'unit', label: 'Street width' }]): FormStep => ({
  id: 's1',
  title: 'Dicing',
  fields,
  rules,
});

function Harness({ initial, onChange }: { initial: FormStep; onChange: (s: FormStep) => void }) {
  const [current, setCurrent] = useState(initial);
  const update = (next: FormStep) => {
    setCurrent(next);
    onChange(next);
  };
  return (
    <StepEditor
      step={current}
      stepNumber={1}
      totalSteps={1}
      allSteps={[current]}
      onUpdate={update}
      onDelete={vi.fn()}
      onMoveUp={vi.fn()}
      onMoveDown={vi.fn()}
    />
  );
}

describe('StepRulesEditor in the step editor', () => {
  it('shows an empty state with Add rule enabled when the step has answerable fields', async () => {
    const { container } = render(<Harness initial={step()} onChange={vi.fn()} />);
    expect(screen.getByRole('region', { name: 'Rules' })).toBeInTheDocument();
    expect(screen.getByText(/No validation rules yet/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Add rule' })).toBeEnabled();
    expect((await axe(container)).violations).toEqual([]);
  });

  it('disables Add rule when the step has no answerable fields', () => {
    render(<StepRulesEditor step={step(undefined, [{ id: 'info1', type: 'info', label: 'Note' }])} onUpdate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Add rule' })).toBeDisabled();
    expect(screen.getByText(/Add an answerable field/)).toBeInTheDocument();
  });

  it('lists a constant rule without Edit/Test and edits its severity and message', async () => {
    const onChange = vi.fn();
    const { container } = render(<Harness initial={step([constantRule])} onChange={onChange} />);
    expect(screen.getByText('Street width must be at least 45 um')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Edit' })).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Test' })).not.toBeInTheDocument();
    await userEvent.click(screen.getByRole('combobox', { name: 'When it fails' }));
    await userEvent.click(await screen.findByRole('option', { name: 'Warn only' }));
    expect(onChange).toHaveBeenLastCalledWith(expect.objectContaining({ rules: [{ ...constantRule, severity: 'warning' }] }));
    fireEvent.change(screen.getByRole('textbox', { name: 'Message' }), { target: { value: 'Wider please' } });
    expect(onChange.mock.lastCall?.[0].rules[0]).toMatchObject({ severity: 'warning', message: 'Wider please' });
    expect((await axe(container)).violations).toEqual([]);
  });

  it('adds a new rule in edit mode, toggles Edit and Test, and deletes active rule cleanly', async () => {
    const onChange = vi.fn();
    render(<Harness initial={step()} onChange={onChange} />);
    await userEvent.click(screen.getByRole('button', { name: 'Add rule' }));
    expect(screen.getByRole('combobox', { name: 'Source field' })).toBeInTheDocument();
    expect(screen.getByText('Enter a message before saving.')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Done' }));
    expect(screen.queryByRole('combobox', { name: 'Source field' })).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Edit' }));
    await userEvent.click(screen.getByRole('button', { name: 'Test' }));
    expect(screen.getByText('Test with sample values')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Hide test' }));
    expect(screen.queryByText('Test with sample values')).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Test' }));
    await userEvent.click(screen.getByRole('button', { name: 'Delete rule rule' }));
    expect(onChange.mock.lastCall?.[0]).not.toHaveProperty('rules', expect.anything());
    expect(screen.getByText(/No validation rules yet/)).toBeInTheDocument();
  });

  it('deletes a non-active rule while keeping other rules', async () => {
    const onChange = vi.fn();
    render(<Harness initial={step([constantRule, { ...constantRule, id: 'other' }])} onChange={onChange} />);
    fireEvent.change(screen.getAllByRole('textbox', { name: 'Message' })[1], { target: { value: 'Second' } });
    expect(onChange.mock.lastCall?.[0].rules).toEqual([constantRule, { ...constantRule, id: 'other', message: 'Second' }]);
    await userEvent.click(screen.getByRole('button', { name: 'Delete rule other' }));
    expect(onChange.mock.lastCall?.[0].rules).toEqual([constantRule]);
  });
});
