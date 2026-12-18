import { describe, it, expect } from 'vitest';
import type { FormField, FormStep } from '@/lib/forms/types';
import {
  fieldDragId,
  moveFieldBetweenSteps,
  reorderFieldInStep,
  reorderSteps,
  resolveDragEnd,
  stepDragId,
  stepDropId,
} from '@/lib/forms/reorder';

const field = (id: string, label = id): FormField => ({
  id,
  type: 'text',
  label,
});

const step = (id: string, title: string, fields: FormField[] = []): FormStep => ({
  id,
  title,
  fields,
});

const sample = (): FormStep[] => [
  step('s1', 'First', [field('a', 'Alpha'), field('b', 'Beta'), field('c', 'Gamma')]),
  step('s2', 'Second', [field('d', 'Delta')]),
  step('s3', 'Empty', []),
];

describe('reorder helpers', () => {
  describe('reorderSteps', () => {
    it('moves a step forward without mutating the input', () => {
      const steps = sample();
      const next = reorderSteps(steps, 0, 2);
      expect(next.map((s) => s.id)).toEqual(['s2', 's3', 's1']);
      expect(steps.map((s) => s.id)).toEqual(['s1', 's2', 's3']);
    });

    it('moves a step backward', () => {
      const next = reorderSteps(sample(), 2, 1);
      expect(next.map((s) => s.id)).toEqual(['s1', 's3', 's2']);
    });

    it('returns the same reference for out-of-bounds or no-op indices', () => {
      const steps = sample();
      expect(reorderSteps(steps, 1, 1)).toBe(steps);
      expect(reorderSteps(steps, -1, 1)).toBe(steps);
      expect(reorderSteps(steps, 0, 3)).toBe(steps);
      expect(reorderSteps(steps, 5, 0)).toBe(steps);
      expect(reorderSteps(steps, 0, -2)).toBe(steps);
    });
  });

  describe('reorderFieldInStep', () => {
    it('reorders fields inside the matching step and preserves untouched steps', () => {
      const steps = sample();
      const next = reorderFieldInStep(steps, 's1', 2, 0);
      expect(next[0].fields.map((f) => f.id)).toEqual(['c', 'a', 'b']);
      expect(steps[0].fields.map((f) => f.id)).toEqual(['a', 'b', 'c']);
      expect(next[1]).toBe(steps[1]);
    });

    it('returns the same reference for unknown step or invalid/no-op indices', () => {
      const steps = sample();
      expect(reorderFieldInStep(steps, 'missing', 0, 1)).toBe(steps);
      expect(reorderFieldInStep(steps, 's1', 0, 0)).toBe(steps);
      expect(reorderFieldInStep(steps, 's1', -1, 1)).toBe(steps);
      expect(reorderFieldInStep(steps, 's1', 0, 3)).toBe(steps);
    });
  });

  describe('moveFieldBetweenSteps', () => {
    it('moves a field to a specific index in another step', () => {
      const steps = sample();
      const next = moveFieldBetweenSteps(steps, 's1', 1, 's2', 0);
      expect(next[0].fields.map((f) => f.id)).toEqual(['a', 'c']);
      expect(next[1].fields.map((f) => f.id)).toEqual(['b', 'd']);
      expect(next[2]).toBe(steps[2]);
      expect(steps[0].fields.map((f) => f.id)).toEqual(['a', 'b', 'c']);
    });

    it('moves a field into an empty step and clamps out-of-range target index', () => {
      const next = moveFieldBetweenSteps(sample(), 's1', 0, 's3', 99);
      expect(next[0].fields.map((f) => f.id)).toEqual(['b', 'c']);
      expect(next[2].fields.map((f) => f.id)).toEqual(['a']);

      const clampedLow = moveFieldBetweenSteps(sample(), 's1', 0, 's2', -5);
      expect(clampedLow[1].fields.map((f) => f.id)).toEqual(['a', 'd']);
    });

    it('delegates to reorderFieldInStep when source and target are the same', () => {
      const next = moveFieldBetweenSteps(sample(), 's1', 0, 's1', 2);
      expect(next[0].fields.map((f) => f.id)).toEqual(['b', 'c', 'a']);
    });

    it('returns the same reference when source, target, or index is invalid', () => {
      const steps = sample();
      expect(moveFieldBetweenSteps(steps, 'missing', 0, 's2', 0)).toBe(steps);
      expect(moveFieldBetweenSteps(steps, 's1', 0, 'missing', 0)).toBe(steps);
      expect(moveFieldBetweenSteps(steps, 's1', -1, 's2', 0)).toBe(steps);
      expect(moveFieldBetweenSteps(steps, 's1', 10, 's2', 0)).toBe(steps);
    });
  });

  describe('resolveDragEnd', () => {
    it('returns null when overId is null or matches activeId', () => {
      const steps = sample();
      expect(resolveDragEnd(steps, stepDragId('s1'), null)).toBeNull();
      expect(resolveDragEnd(steps, stepDragId('s1'), stepDragId('s1'))).toBeNull();
      expect(resolveDragEnd(steps, fieldDragId('s1', 'a'), fieldDragId('s1', 'a'))).toBeNull();
    });

    it('reorders steps when dropped on another step, drop zone, or nested field', () => {
      const steps = sample();
      expect(resolveDragEnd(steps, stepDragId('s1'), stepDragId('s3'))?.map((s) => s.id)).toEqual([
        's2',
        's3',
        's1',
      ]);
      expect(resolveDragEnd(steps, stepDragId('s1'), stepDropId('s3'))?.map((s) => s.id)).toEqual([
        's2',
        's3',
        's1',
      ]);
      expect(
        resolveDragEnd(steps, stepDragId('s1'), fieldDragId('s2', 'd'))?.map((s) => s.id),
      ).toEqual(['s2', 's1', 's3']);
    });

    it('returns null when a step is dropped onto its own drop zone or unknown target', () => {
      const steps = sample();
      expect(resolveDragEnd(steps, stepDragId('s1'), stepDropId('s1'))).toBeNull();
      expect(resolveDragEnd(steps, stepDragId('s1'), fieldDragId('s1', 'a'))).toBeNull();
      expect(resolveDragEnd(steps, stepDragId('s1'), 'unknown')).toBeNull();
    });

    it('reorders fields within the same step', () => {
      const next = resolveDragEnd(sample(), fieldDragId('s1', 'a'), fieldDragId('s1', 'c'));
      expect(next?.[0].fields.map((f) => f.id)).toEqual(['b', 'c', 'a']);
    });

    it('moves a field onto a field in another step', () => {
      const next = resolveDragEnd(sample(), fieldDragId('s1', 'b'), fieldDragId('s2', 'd'));
      expect(next?.[0].fields.map((f) => f.id)).toEqual(['a', 'c']);
      expect(next?.[1].fields.map((f) => f.id)).toEqual(['b', 'd']);
    });

    it('appends a field when dropped onto another step or its empty drop zone', () => {
      const ontoEmpty = resolveDragEnd(sample(), fieldDragId('s1', 'a'), stepDropId('s3'));
      expect(ontoEmpty?.[0].fields.map((f) => f.id)).toEqual(['b', 'c']);
      expect(ontoEmpty?.[2].fields.map((f) => f.id)).toEqual(['a']);

      const ontoStep = resolveDragEnd(sample(), fieldDragId('s1', 'a'), stepDragId('s2'));
      expect(ontoStep?.[0].fields.map((f) => f.id)).toEqual(['b', 'c']);
      expect(ontoStep?.[1].fields.map((f) => f.id)).toEqual(['d', 'a']);
    });

    it('returns null when a field is dropped on its own step container or unknown target', () => {
      const steps = sample();
      expect(resolveDragEnd(steps, fieldDragId('s1', 'a'), stepDragId('s1'))).toBeNull();
      expect(resolveDragEnd(steps, fieldDragId('s1', 'a'), stepDropId('s1'))).toBeNull();
      expect(resolveDragEnd(steps, fieldDragId('s1', 'a'), 'unknown')).toBeNull();
    });

    it('returns null for an unknown activeId', () => {
      expect(resolveDragEnd(sample(), 'unknown', stepDragId('s1'))).toBeNull();
    });
  });
});
