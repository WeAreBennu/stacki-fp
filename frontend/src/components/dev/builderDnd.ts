import { closestCorners, pointerWithin, type Announcements, type CollisionDetection } from '@dnd-kit/core';
import type { FormStep } from '@/lib/forms/types';
import { fieldDragId, stepDragId, stepDropId } from '@/lib/forms/reorder';

export interface DragItemSummary {
  kind: 'step' | 'field';
  eyebrow: string;
  title: string;
  announcement: string;
}

export function describeDragItem(steps: readonly FormStep[], id: string): DragItemSummary | null {
  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i];
    const stepTitle = step.title || `Step ${i + 1}`;
    if (stepDragId(step.id) === id || stepDropId(step.id) === id) {
      return {
        kind: 'step',
        eyebrow: `Step ${i + 1}`,
        title: stepTitle,
        announcement: `step ${i + 1}, ${stepTitle}`,
      };
    }
    for (let j = 0; j < step.fields.length; j += 1) {
      const field = step.fields[j];
      if (fieldDragId(step.id, field.id) === id) {
        const label = field.label || `Field ${j + 1}`;
        return {
          kind: 'field',
          eyebrow: `Field ${j + 1}`,
          title: label,
          announcement: `field ${label} in step ${i + 1}`,
        };
      }
    }
  }
  return null;
}

const labelFor = (steps: readonly FormStep[], id: string | number): string =>
  describeDragItem(steps, String(id))?.announcement ?? String(id);

export function createDndAnnouncements(steps: readonly FormStep[]): Announcements {
  return {
    onDragStart: ({ active }) => `Picked up ${labelFor(steps, active.id)}.`,
    onDragOver: ({ active, over }) =>
      over
        ? `Moved ${labelFor(steps, active.id)} over ${labelFor(steps, over.id)}.`
        : `${labelFor(steps, active.id)} is no longer over a drop target.`,
    onDragEnd: ({ active, over }) =>
      over
        ? `Dropped ${labelFor(steps, active.id)} onto ${labelFor(steps, over.id)}.`
        : `Dropped ${labelFor(steps, active.id)} without changing order.`,
    onDragCancel: ({ active }) => `Dragging cancelled. ${labelFor(steps, active.id)} returned to its position.`,
  };
}

export const builderCollisionDetection: CollisionDetection = (args) => {
  const pointerHits = pointerWithin(args);
  return pointerHits.length > 0 ? pointerHits : closestCorners(args);
};
