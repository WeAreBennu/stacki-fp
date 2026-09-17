import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionalLogicEditor } from '@/components/dev/ConditionalLogicEditor';
import type { FormStep } from '@/lib/forms/types';

const allSteps: FormStep[] = [
  {
    id: 'step_1',
    title: 'Step 1',
    fields: [{ id: 'service_type', type: 'text', label: 'Service Type' }],
  },
  { id: 'step_2', title: 'Step 2', fields: [] },
];

describe('ConditionalLogicEditor', () => {
  it('shows an empty-state message when there are no fields in prior steps', () => {
    render(
      <ConditionalLogicEditor
        conditions={undefined}
        allSteps={[{ id: 'step_1', title: 'Step 1', fields: [] }]}
        currentStepId="step_1"
        onUpdate={vi.fn()}
      />
    );

    expect(screen.getByText(/Add fields to previous steps/)).toBeInTheDocument();
  });

  it('shows "Always visible" when there are no conditions yet', () => {
    render(
      <ConditionalLogicEditor conditions={undefined} allSteps={allSteps} currentStepId="step_2" onUpdate={vi.fn()} />
    );

    expect(screen.getByText(/Always visible/)).toBeInTheDocument();
  });

  it('starts a new rule group when Add Rule is clicked from the empty state', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();

    render(
      <ConditionalLogicEditor conditions={undefined} allSteps={allSteps} currentStepId="step_2" onUpdate={onUpdate} />
    );

    await user.click(screen.getByRole('button', { name: '+ Add Rule' }));

    expect(onUpdate).toHaveBeenCalledWith({
      logic: 'AND',
      rules: [{ field: 'step_1.service_type', operator: 'eq', value: '' }],
    });
  });

  it('normalizes a legacy flat array of conditions into a ConditionGroup for editing', () => {
    render(
      <ConditionalLogicEditor
        conditions={[{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }]}
        allSteps={allSteps}
        currentStepId="step_2"
        onUpdate={vi.fn()}
      />
    );

    expect(screen.getByText('Condition 1')).toBeInTheDocument();
  });

  it('renders an existing ConditionGroup as-is', () => {
    render(
      <ConditionalLogicEditor
        conditions={{ logic: 'OR', rules: [{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }] }}
        allSteps={allSteps}
        currentStepId="step_2"
        onUpdate={vi.fn()}
      />
    );

    expect(screen.getByText('Condition 1')).toBeInTheDocument();
  });

  it('calls onUpdate with undefined once the last rule is removed', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();

    render(
      <ConditionalLogicEditor
        conditions={[{ field: 'step_1.service_type', operator: 'eq', value: 'dicing' }]}
        allSteps={allSteps}
        currentStepId="step_2"
        onUpdate={onUpdate}
      />
    );

    await user.click(screen.getByRole('button', { name: 'Delete condition 1' }));

    expect(onUpdate).toHaveBeenCalledWith(undefined);
  });
});
