import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { StepEditor } from '@/components/dev/StepEditor';

const fieldProps: Array<{
  dragHandle?: ReactNode;
  onMoveToStep?: (targetStepId: string) => void;
}> = [];

vi.mock('@/components/dev/FieldEditor', () => ({
  FieldEditor: (props: { dragHandle?: ReactNode; onMoveToStep?: (targetStepId: string) => void }) => {
    fieldProps.push(props);
    return <div>{props.dragHandle}</div>;
  },
}));

vi.mock('@/components/dev/ConditionalLogicEditor', () => ({
  ConditionalLogicEditor: () => null,
}));

describe('StepEditor drag-and-drop wiring', () => {
  beforeEach(() => {
    fieldProps.length = 0;
  });

  it('renders step and field drag handles and forwards onMoveFieldToStep', () => {
    const onMoveFieldToStep = vi.fn();
    const step = {
      id: 's1',
      title: 'Prep',
      fields: [
        { id: 'a', type: 'text', label: 'Lot' },
        { id: 'b', type: 'text', label: '' },
      ],
    } as never;

    render(
      <StepEditor
        step={step}
        stepNumber={1}
        totalSteps={2}
        allSteps={[step, { id: 's2', title: 'Next', fields: [] } as never]}
        dragHandle={<button type="button">Step handle</button>}
        onMoveFieldToStep={onMoveFieldToStep}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Step handle' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Drag field 1: Lot' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Drag field 2' })).toBeInTheDocument();

    fieldProps[1].onMoveToStep?.('s2');
    expect(onMoveFieldToStep).toHaveBeenCalledWith(1, 's2');
  });
});
