import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FieldEditor } from '@/components/dev/FieldEditor';

const selectProps: Array<{
  label: string;
  value: string;
  options: Array<{ value: string; label: string }>;
  onChange: (value: string) => void;
}> = [];

vi.mock('@/components/dev/FieldEditorBasic', () => ({ FieldEditorBasic: () => null }));
vi.mock('@/components/dev/FieldEditorValidation', () => ({ FieldEditorValidation: () => null }));
vi.mock('@/components/dev/FieldEditorHelp', () => ({ FieldEditorHelp: () => null }));
vi.mock('@/components/dev/ConditionalLogicEditor', () => ({ ConditionalLogicEditor: () => null }));
vi.mock('@/components/dev/LabeledSelect', () => ({
  LabeledSelect: (props: {
    label: string;
    value: string;
    options: Array<{ value: string; label: string }>;
    onChange: (value: string) => void;
  }) => {
    selectProps.push(props);
    return <div>{props.label}</div>;
  },
}));

const field = { id: 'lot', type: 'text', label: 'Lot' } as never;
const twoSteps = [
  { id: 's1', title: 'Start', fields: [] },
  { id: 's2', title: '', fields: [] },
] as never;

describe('FieldEditor drag handle and move-to-step', () => {
  beforeEach(() => {
    selectProps.length = 0;
  });

  it('renders the drag handle and lets a user move a field to another step', () => {
    const onMoveToStep = vi.fn();
    render(
      <FieldEditor
        field={field}
        fieldNumber={1}
        totalFields={1}
        allSteps={twoSteps}
        takenIds={[]}
        currentStepId="s1"
        dragHandle={<button type="button">Handle</button>}
        onMoveToStep={onMoveToStep}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />,
    );

    expect(screen.getByRole('button', { name: 'Handle' })).toBeInTheDocument();
    expect(selectProps).toHaveLength(1);
    expect(selectProps[0].options).toEqual([
      { value: 's1', label: 'Step 1: Start' },
      { value: 's2', label: 'Step 2' },
    ]);

    selectProps[0].onChange('s1');
    expect(onMoveToStep).not.toHaveBeenCalled();

    selectProps[0].onChange('s2');
    expect(onMoveToStep).toHaveBeenCalledWith('s2');
  });

  it('hides move-to-step when nested or when there is only one step', () => {
    const { rerender } = render(
      <FieldEditor
        nested
        field={field}
        fieldNumber={1}
        totalFields={1}
        allSteps={twoSteps}
        takenIds={[]}
        currentStepId="s1"
        onMoveToStep={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />,
    );
    expect(screen.queryByText('Move to step')).toBeNull();

    rerender(
      <FieldEditor
        field={field}
        fieldNumber={1}
        totalFields={1}
        allSteps={[{ id: 's1', title: 'Only', fields: [] }] as never}
        takenIds={[]}
        currentStepId="s1"
        onMoveToStep={vi.fn()}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />,
    );
    expect(screen.queryByText('Move to step')).toBeNull();
  });
});
