import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useMultiStep } from '@/components/forms/useMultiStep';
import type { FormStep } from '@/lib/forms/types';

const steps: FormStep[] = [
  { id: 'step_1', title: 'Step 1', fields: [] },
  { id: 'step_2', title: 'Step 2', fields: [] },
];

describe('useMultiStep', () => {
  it('starts on the first step by default', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}));

    expect(result.current.currentStep).toBe(0);
    expect(result.current.currentStepData.id).toBe('step_1');
  });

  it('advances to the next step on goNext', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}));

    act(() => result.current.goNext());

    expect(result.current.currentStep).toBe(1);
    expect(result.current.currentStepData.id).toBe('step_2');
  });

  it('does not advance past the last step', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}, 1));

    act(() => result.current.goNext());

    expect(result.current.currentStep).toBe(1);
  });

  it('does not go before the first step', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}));

    act(() => result.current.goPrevious());

    expect(result.current.currentStep).toBe(0);
  });

  it('goes back a step with goPrevious', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}, 1));

    act(() => result.current.goPrevious());

    expect(result.current.currentStep).toBe(0);
  });

  it('excludes a step whose showIf condition is not met', () => {
    const conditionalSteps: FormStep[] = [
      { id: 'step_1', title: 'Step 1', fields: [] },
      {
        id: 'step_2',
        title: 'Step 2',
        fields: [],
        showIf: [{ field: 'step_1.wants_extra', operator: 'eq', value: true }],
      },
      { id: 'step_3', title: 'Step 3', fields: [] },
    ];

    const { result } = renderHook(() =>
      useMultiStep(conditionalSteps, { step_1: { wants_extra: false } })
    );

    expect(result.current.visibleSteps.map(s => s.id)).toEqual(['step_1', 'step_3']);
  });

  it('includes a conditional step once its condition becomes true', () => {
    const conditionalSteps: FormStep[] = [
      { id: 'step_1', title: 'Step 1', fields: [] },
      {
        id: 'step_2',
        title: 'Step 2',
        fields: [],
        showIf: [{ field: 'step_1.wants_extra', operator: 'eq', value: true }],
      },
    ];

    const { result } = renderHook(() =>
      useMultiStep(conditionalSteps, { step_1: { wants_extra: true } })
    );

    expect(result.current.visibleSteps.map(s => s.id)).toEqual(['step_1', 'step_2']);
  });

  it('jumps directly to a given step index', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}));

    act(() => result.current.goToStep(1));

    expect(result.current.currentStep).toBe(1);
  });

  it('ignores an out-of-range goToStep index', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}));

    act(() => result.current.goToStep(5));

    expect(result.current.currentStep).toBe(0);
  });

  it('reports isFirstStep and isLastStep correctly', () => {
    const { result } = renderHook(() => useMultiStep(steps, {}, 1));

    expect(result.current.isFirstStep).toBe(false);
    expect(result.current.isLastStep).toBe(true);
  });
});
