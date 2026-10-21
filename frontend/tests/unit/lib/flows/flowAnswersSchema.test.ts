// Tests for flowAnswersSchema: the zod envelope check for a whole order.
import { describe, it, expect } from 'vitest';
import { flowAnswersSchema } from '@/lib/flows/flowAnswersSchema';
import { emptyAnswers } from '@/lib/flows/answers';
import type { Build } from '@/lib/flows/types';

const idFor = (i: number) => `b_${i.toString(36).padStart(10, 'a')}`;

const build = (over: Partial<Build> = {}): Build => ({
  id: 'b_aaaaaaaaaa',
  type: 'standard',
  name: 'A',
  dieArrival: 'tape',
  modules: {},
  ...over,
});

const withBuilds = (builds: Build[]) => ({ ...emptyAnswers(), builds });

describe('flowAnswersSchema', () => {
  it('accepts an empty envelope', () => {
    expect(flowAnswersSchema.safeParse(emptyAnswers()).success).toBe(true);
  });

  it('rejects an extra top-level key', () => {
    expect(flowAnswersSchema.safeParse({ ...emptyAnswers(), extra: {} }).success).toBe(false);
  });

  it('rejects 11 builds and accepts 10', () => {
    const eleven = Array.from({ length: 11 }, (_, i) =>
      build({ id: idFor(i), name: `Build ${i}` }),
    );
    const ten = eleven.slice(0, 10);
    expect(flowAnswersSchema.safeParse(withBuilds(eleven)).success).toBe(false);
    expect(flowAnswersSchema.safeParse(withBuilds(ten)).success).toBe(true);
  });

  it('rejects a bad build id', () => {
    const result = flowAnswersSchema.safeParse(withBuilds([build({ id: 'b_short' })]));
    expect(result.success).toBe(false);
  });

  it('rejects an unknown die arrival', () => {
    const bad = { ...build(), dieArrival: 'box' } as unknown as Build;
    expect(flowAnswersSchema.safeParse(withBuilds([bad])).success).toBe(false);
  });

  it('rejects an empty or over-long build name', () => {
    expect(flowAnswersSchema.safeParse(withBuilds([build({ name: '   ' })])).success).toBe(false);
    expect(
      flowAnswersSchema.safeParse(withBuilds([build({ name: 'x'.repeat(61) })])).success,
    ).toBe(false);
  });

  it('rejects duplicate names that differ only by case and spaces', () => {
    const result = flowAnswersSchema.safeParse(
      withBuilds([
        build({ id: idFor(0), name: 'A' }),
        build({ id: idFor(1), name: ' a ' }),
      ]),
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues).toEqual([
      expect.objectContaining({
        message: 'Another build already has this name',
        path: ['builds', 1, 'name'],
      }),
    ]);
  });

  it('rejects duplicate build ids', () => {
    const result = flowAnswersSchema.safeParse(
      withBuilds([
        build({ id: idFor(0), name: 'A' }),
        build({ id: idFor(0), name: 'B' }),
      ]),
    );
    expect(result.success).toBe(false);
    if (result.success) return;
    expect(result.error.issues).toEqual([
      expect.objectContaining({ message: 'Duplicate build id', path: ['builds', 1, 'id'] }),
    ]);
  });
});
