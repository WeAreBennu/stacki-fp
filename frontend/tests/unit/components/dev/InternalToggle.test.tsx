import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { axe } from 'vitest-axe';
import { FieldEditor } from '@/components/dev/FieldEditor';
import { StepEditor } from '@/components/dev/StepEditor';
import type { FormField, FormStep } from '@/lib/forms/types';

const field: FormField = { id: 'qp_note', type: 'text', label: 'QP note' };
const step: FormStep = { id: 'review', title: 'QP review', fields: [] };

const fieldEditor = (over: Partial<Parameters<typeof FieldEditor>[0]>) => (
  <FieldEditor
    field={field}
    fieldNumber={1}
    totalFields={1}
    allSteps={[step]}
    takenIds={[]}
    currentStepId="review"
    onUpdate={vi.fn()}
    onDelete={vi.fn()}
    onMoveUp={vi.fn()}
    onMoveDown={vi.fn()}
    {...over}
  />
);

describe('Internal (QP only) toggle', () => {
  it('marks a field internal and clears the flag again', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    const { container, rerender } = render(fieldEditor({ onUpdate }));
    const toggle = screen.getByRole('checkbox', { name: 'Internal (QP only)' });
    expect(toggle).toHaveAccessibleDescription(/Clients never see this field/);
    await user.click(toggle);
    expect(onUpdate).toHaveBeenLastCalledWith({ ...field, internal: true });
    expect((await axe(container)).violations).toEqual([]);

    rerender(fieldEditor({ onUpdate, field: { ...field, internal: true } }));
    await user.click(screen.getByRole('checkbox', { name: 'Internal (QP only)' }));
    expect(onUpdate).toHaveBeenLastCalledWith(field);
  });

  it('is not offered on a group child', () => {
    render(fieldEditor({ nested: true }));
    expect(screen.queryByRole('checkbox', { name: 'Internal (QP only)' })).not.toBeInTheDocument();
  });

  it('marks a step internal', async () => {
    const user = userEvent.setup();
    const onUpdate = vi.fn();
    render(
      <StepEditor
        step={step}
        stepNumber={1}
        totalSteps={1}
        allSteps={[step]}
        onUpdate={onUpdate}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />,
    );
    const toggle = screen.getByRole('checkbox', { name: 'Internal (QP only)' });
    expect(toggle).toHaveAccessibleDescription(/Clients never see this step/);
    await user.click(toggle);
    expect(onUpdate).toHaveBeenLastCalledWith({ ...step, internal: true });
  });
});
