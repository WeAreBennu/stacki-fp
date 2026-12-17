import { describe, it, expect, vi, beforeEach } from 'vitest';
import { act, render, screen } from '@testing-library/react';
import type { ReactNode } from 'react';
import { fieldDragId, stepDragId } from '@/lib/forms/reorder';

let dndHandlers: {
  onDragStart?: (e: { active: { id: string } }) => void;
  onDragCancel?: () => void;
  onDragEnd?: (e: { active: { id: string }; over: { id: string } | null }) => void;
} = {};

const stepProps: Array<{
  step: { id: string };
  dragHandle?: ReactNode;
  onMoveFieldToStep?: (fieldIndex: number, targetStepId: string) => void;
}> = [];

vi.mock('@dnd-kit/core', async (importActual) => {
  const actual = await importActual<typeof import('@dnd-kit/core')>();
  return {
    ...actual,
    DndContext: ({
      children,
      onDragStart,
      onDragCancel,
      onDragEnd,
    }: {
      children: ReactNode;
      onDragStart?: (e: { active: { id: string } }) => void;
      onDragCancel?: () => void;
      onDragEnd?: (e: { active: { id: string }; over: { id: string } | null }) => void;
    }) => {
      dndHandlers = { onDragStart, onDragCancel, onDragEnd };
      return <div>{children}</div>;
    },
    DragOverlay: ({ children }: { children: ReactNode }) => <div data-testid="overlay">{children}</div>,
  };
});

vi.mock('@/components/dev/StepEditor', () => ({
  StepEditor: (props: {
    step: { id: string };
    dragHandle?: ReactNode;
    onMoveFieldToStep?: (fieldIndex: number, targetStepId: string) => void;
  }) => {
    stepProps.push(props);
    return (
      <div data-testid={`step-${props.step.id}`}>
        {props.dragHandle}
      </div>
    );
  },
}));

vi.mock('@/components/dev/FormPreview', () => ({
  FormPreview: () => <div />,
}));

vi.mock('@/components/dev/FormMetadata', () => ({
  FormMetadata: () => <div />,
}));

const useFormBuilderMock = vi.fn();
vi.mock('@/components/dev/useFormBuilder', () => ({
  useFormBuilder: (...args: unknown[]) => useFormBuilderMock(...args),
}));

import { FormBuilder } from '@/components/dev/FormBuilder';

function state() {
  return {
    name: 'Intake',
    description: '',
    documentNumber: '',
    documentRevision: '',
    steps: [
      { id: 's1', title: 'First', fields: [{ id: 'a', type: 'text', label: 'Alpha' }] },
      { id: 's2', title: '', fields: [] },
    ],
    saving: false,
    error: null,
    success: false,
    setName: vi.fn(),
    setDescription: vi.fn(),
    setDocumentNumber: vi.fn(),
    setDocumentRevision: vi.fn(),
    setSteps: vi.fn(),
    setError: vi.fn(),
    saveForm: vi.fn(),
    flowUsages: vi.fn(() => []),
  };
}

describe('FormBuilder drag-and-drop', () => {
  beforeEach(() => {
    dndHandlers = {};
    stepProps.length = 0;
    useFormBuilderMock.mockReset();
  });

  it('renders step drag handles and handles drag overlay start, cancel, and end', () => {
    const s = state();
    useFormBuilderMock.mockReturnValue(s);
    render(<FormBuilder formId="form-1" />);

    expect(screen.getByRole('button', { name: 'Drag step 1: First' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Drag step 2' })).toBeInTheDocument();

    act(() => {
      dndHandlers.onDragStart?.({ active: { id: stepDragId('s1') } });
    });
    expect(screen.getByTestId('overlay')).toHaveTextContent('First');

    act(() => {
      dndHandlers.onDragCancel?.();
    });
    expect(screen.getByTestId('overlay')).toBeEmptyDOMElement();

    act(() => {
      dndHandlers.onDragEnd?.({ active: { id: stepDragId('s1') }, over: null });
    });
    expect(s.setSteps).not.toHaveBeenCalled();

    act(() => {
      dndHandlers.onDragEnd?.({ active: { id: fieldDragId('s1', 'a') }, over: { id: stepDragId('s2') } });
    });
    const next = s.setSteps.mock.calls[0][0];
    expect(next[0].fields).toEqual([]);
    expect(next[1].fields.map((f: { id: string }) => f.id)).toEqual(['a']);
  });

  it('moves a field to another step via onMoveFieldToStep and ignores no-ops', () => {
    const s = state();
    useFormBuilderMock.mockReturnValue(s);
    render(<FormBuilder formId="form-1" />);

    stepProps[0].onMoveFieldToStep?.(0, 's1');
    stepProps[0].onMoveFieldToStep?.(0, 'missing');
    expect(s.setSteps).not.toHaveBeenCalled();

    stepProps[0].onMoveFieldToStep?.(0, 's2');
    const next = s.setSteps.mock.calls[0][0];
    expect(next[0].fields).toEqual([]);
    expect(next[1].fields.map((f: { id: string }) => f.id)).toEqual(['a']);
  });
});
