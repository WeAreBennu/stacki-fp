import { describe, it, expect, vi } from 'vitest';
import { render } from '@testing-library/react';
import { StepEditor } from '@/components/dev/StepEditor';

const fieldProps: Array<{ takenIds: string[] }> = [];

vi.mock('@/components/dev/FieldEditor', () => ({
  FieldEditor: (props: { takenIds: string[] }) => {
    fieldProps.push(props);
    return null;
  },
}));

vi.mock('@/components/dev/ConditionalLogicEditor', () => ({
  ConditionalLogicEditor: () => null,
}));

describe('StepEditor takenIds (coverage)', () => {
  it('returns every known id when the field is not part of the form index', () => {
    fieldProps.length = 0;
    const step = {
      id: 'step-1',
      title: 'Only',
      description: '',
      showIf: [],
      fields: [{ id: 'ghost', type: 'text', label: 'Ghost' }],
    } as never;
    render(
      <StepEditor
        step={step}
        stepNumber={1}
        totalSteps={1}
        allSteps={[]}
        onUpdate={vi.fn()}
        onDelete={vi.fn()}
        onMoveUp={vi.fn()}
        onMoveDown={vi.fn()}
      />
    );
    expect(fieldProps[0].takenIds).toEqual([]);
  });
});
