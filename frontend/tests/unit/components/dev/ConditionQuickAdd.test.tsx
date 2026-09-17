import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ConditionQuickAdd } from '@/components/dev/ConditionQuickAdd';
import type { AvailableField } from '@/components/dev/conditionalLogicShared';

const availableFields: AvailableField[] = [
  { stepId: 'step_1', stepTitle: 'Step 1', fieldId: 'service_type', fieldLabel: 'Service Type', fieldType: 'text' },
];

describe('ConditionQuickAdd', () => {
  it('adds a condition for the clicked field', async () => {
    const user = userEvent.setup();
    const onAddField = vi.fn();

    render(
      <ConditionQuickAdd availableFields={availableFields} onAddField={onAddField} onAddRegex={vi.fn()} />
    );

    await user.click(screen.getByRole('button', { name: 'Service Type' }));

    expect(onAddField).toHaveBeenCalledWith(availableFields[0]);
  });

  it('adds a regex condition for the clicked preset', async () => {
    const user = userEvent.setup();
    const onAddRegex = vi.fn();

    render(
      <ConditionQuickAdd availableFields={availableFields} onAddField={vi.fn()} onAddRegex={onAddRegex} />
    );

    await user.click(screen.getByRole('button', { name: 'Numbers only' }));

    expect(onAddRegex).toHaveBeenCalledWith(
      expect.objectContaining({ label: 'Numbers only', pattern: '^[0-9]+$' })
    );
  });

  it('renders nothing when there are no available fields', () => {
    const { container } = render(
      <ConditionQuickAdd availableFields={[]} onAddField={vi.fn()} onAddRegex={vi.fn()} />
    );

    expect(container).toBeEmptyDOMElement();
  });
});
