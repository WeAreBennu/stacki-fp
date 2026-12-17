import { describe, it, expect, vi, beforeEach } from 'vitest';
import type { FormStep } from '@/lib/forms/types';
import { fieldDragId, stepDragId, stepDropId } from '@/lib/forms/reorder';

const pointerWithinMock = vi.fn();
const closestCornersMock = vi.fn();

vi.mock('@dnd-kit/core', () => ({
  pointerWithin: (...args: unknown[]) => pointerWithinMock(...args),
  closestCorners: (...args: unknown[]) => closestCornersMock(...args),
}));

import { builderCollisionDetection, createDndAnnouncements, describeDragItem } from '@/components/dev/builderDnd';

const steps: FormStep[] = [
  {
    id: 's1',
    title: 'Wafer prep',
    fields: [
      { id: 'f1', type: 'text', label: 'Lot number' },
      { id: 'f2', type: 'text', label: '' },
    ],
  },
  {
    id: 's2',
    title: '',
    fields: [],
  },
];

describe('builderDnd helpers', () => {
  beforeEach(() => {
    pointerWithinMock.mockReset();
    closestCornersMock.mockReset();
  });

  it('describes steps, drop zones, fields, fallbacks for empty labels, and unknown ids', () => {
    expect(describeDragItem(steps, stepDragId('s1'))).toEqual({
      kind: 'step',
      eyebrow: 'Step 1',
      title: 'Wafer prep',
      announcement: 'step 1, Wafer prep',
    });
    expect(describeDragItem(steps, stepDropId('s2'))).toEqual({
      kind: 'step',
      eyebrow: 'Step 2',
      title: 'Step 2',
      announcement: 'step 2, Step 2',
    });
    expect(describeDragItem(steps, fieldDragId('s1', 'f1'))).toEqual({
      kind: 'field',
      eyebrow: 'Field 1',
      title: 'Lot number',
      announcement: 'field Lot number in step 1',
    });
    expect(describeDragItem(steps, fieldDragId('s1', 'f2'))).toEqual({
      kind: 'field',
      eyebrow: 'Field 2',
      title: 'Field 2',
      announcement: 'field Field 2 in step 1',
    });
    expect(describeDragItem(steps, 'unknown')).toBeNull();
  });

  it('builds screen-reader announcements for all drag events and unknown ids', () => {
    const announcements = createDndAnnouncements(steps);
    const active = { id: fieldDragId('s1', 'f1') } as never;
    const over = { id: stepDropId('s2') } as never;
    const unknown = { id: 'raw-id' } as never;

    expect(announcements.onDragStart({ active } as never)).toBe('Picked up field Lot number in step 1.');
    expect(announcements.onDragOver?.({ active, over } as never)).toBe(
      'Moved field Lot number in step 1 over step 2, Step 2.',
    );
    expect(announcements.onDragOver?.({ active, over: null } as never)).toBe(
      'field Lot number in step 1 is no longer over a drop target.',
    );
    expect(announcements.onDragEnd({ active, over } as never)).toBe(
      'Dropped field Lot number in step 1 onto step 2, Step 2.',
    );
    expect(announcements.onDragEnd({ active: unknown, over: null } as never)).toBe(
      'Dropped raw-id without changing order.',
    );
    expect(announcements.onDragCancel?.({ active } as never)).toBe(
      'Dragging cancelled. field Lot number in step 1 returned to its position.',
    );
  });

  it('prefers pointerWithin collisions and falls back to closestCorners', () => {
    const args = { collisionRect: {} } as never;
    const hit = [{ id: 'a' }];
    const fallback = [{ id: 'b' }];

    pointerWithinMock.mockReturnValueOnce(hit);
    expect(builderCollisionDetection(args)).toBe(hit);
    expect(closestCornersMock).not.toHaveBeenCalled();

    pointerWithinMock.mockReturnValueOnce([]);
    closestCornersMock.mockReturnValueOnce(fallback);
    expect(builderCollisionDetection(args)).toBe(fallback);
  });
});
