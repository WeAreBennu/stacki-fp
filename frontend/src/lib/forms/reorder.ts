import type { FormStep } from './types';

export const stepDragId = (stepId: string): string => `step:${stepId}`;
export const stepDropId = (stepId: string): string => `step-drop:${stepId}`;
export const fieldDragId = (stepId: string, fieldId: string): string => `field:${stepId}:${fieldId}`;

interface FieldLocation {
  step: FormStep;
  stepIndex: number;
  fieldIndex: number;
}

function moveItem<T>(items: readonly T[], fromIndex: number, toIndex: number): T[] {
  const next = [...items];
  const [moved] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, moved);
  return next;
}

const isValidIndex = (length: number, index: number): boolean => index >= 0 && index < length;

export function reorderSteps(steps: FormStep[], fromIndex: number, toIndex: number): FormStep[] {
  if (fromIndex === toIndex || !isValidIndex(steps.length, fromIndex) || !isValidIndex(steps.length, toIndex)) {
    return steps;
  }
  return moveItem(steps, fromIndex, toIndex);
}

export function reorderFieldInStep(
  steps: FormStep[],
  stepId: string,
  fromIndex: number,
  toIndex: number,
): FormStep[] {
  const stepIndex = steps.findIndex((step) => step.id === stepId);
  if (stepIndex < 0) return steps;
  const target = steps[stepIndex];
  if (
    fromIndex === toIndex ||
    !isValidIndex(target.fields.length, fromIndex) ||
    !isValidIndex(target.fields.length, toIndex)
  ) {
    return steps;
  }
  return steps.map((step, index) =>
    index === stepIndex ? { ...step, fields: moveItem(step.fields, fromIndex, toIndex) } : step,
  );
}

export function moveFieldBetweenSteps(
  steps: FormStep[],
  sourceStepId: string,
  fieldIndex: number,
  targetStepId: string,
  targetIndex: number,
): FormStep[] {
  if (sourceStepId === targetStepId) {
    return reorderFieldInStep(steps, sourceStepId, fieldIndex, targetIndex);
  }
  const sourceIndex = steps.findIndex((step) => step.id === sourceStepId);
  const destinationIndex = steps.findIndex((step) => step.id === targetStepId);
  if (sourceIndex < 0 || destinationIndex < 0) return steps;

  const source = steps[sourceIndex];
  if (!isValidIndex(source.fields.length, fieldIndex)) return steps;

  const moved = source.fields[fieldIndex];
  const destination = steps[destinationIndex];
  const clampedTarget = Math.max(0, Math.min(targetIndex, destination.fields.length));

  return steps.map((step, index) => {
    if (index === sourceIndex) {
      return { ...step, fields: step.fields.filter((_, i) => i !== fieldIndex) };
    }
    if (index === destinationIndex) {
      const fields = [...step.fields];
      fields.splice(clampedTarget, 0, moved);
      return { ...step, fields };
    }
    return step;
  });
}

function findFieldLocation(steps: readonly FormStep[], dragId: string): FieldLocation | null {
  for (let stepIndex = 0; stepIndex < steps.length; stepIndex += 1) {
    const step = steps[stepIndex];
    const fieldIndex = step.fields.findIndex((field) => fieldDragId(step.id, field.id) === dragId);
    if (fieldIndex >= 0) return { step, stepIndex, fieldIndex };
  }
  return null;
}

function findStepIndexForTarget(steps: readonly FormStep[], targetId: string): number {
  const direct = steps.findIndex((step) => stepDragId(step.id) === targetId || stepDropId(step.id) === targetId);
  if (direct >= 0) return direct;
  const nested = findFieldLocation(steps, targetId);
  return nested ? nested.stepIndex : -1;
}

export function resolveDragEnd(steps: FormStep[], activeId: string, overId: string | null): FormStep[] | null {
  if (!overId || activeId === overId) return null;

  const activeStepIndex = steps.findIndex((step) => stepDragId(step.id) === activeId);
  if (activeStepIndex >= 0) {
    const targetStepIndex = findStepIndexForTarget(steps, overId);
    if (targetStepIndex < 0 || targetStepIndex === activeStepIndex) return null;
    return reorderSteps(steps, activeStepIndex, targetStepIndex);
  }

  const activeField = findFieldLocation(steps, activeId);
  if (!activeField) return null;

  const overField = findFieldLocation(steps, overId);
  if (overField) {
    if (activeField.step.id === overField.step.id) {
      return reorderFieldInStep(steps, activeField.step.id, activeField.fieldIndex, overField.fieldIndex);
    }
    return moveFieldBetweenSteps(steps, activeField.step.id, activeField.fieldIndex, overField.step.id, overField.fieldIndex);
  }

  const overStep = steps.find((step) => stepDragId(step.id) === overId || stepDropId(step.id) === overId);
  if (!overStep || overStep.id === activeField.step.id) return null;
  return moveFieldBetweenSteps(steps, activeField.step.id, activeField.fieldIndex, overStep.id, overStep.fields.length);
}
