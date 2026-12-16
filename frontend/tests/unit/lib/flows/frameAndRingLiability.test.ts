import { describe, it, expect } from 'vitest';
import { waferPrep } from '@/lib/flows/modules/waferPrep';

describe('Issue #231: frame and ring liability disclaimer', () => {
  it('includes QP liability disclaimer on frame_and_ring helpText', () => {
    const picking = waferPrep.steps.find((s) => s.id === 'picking')!;
    const frameAndRing = picking.fields.find((f) => f.id === 'frame_and_ring')!;
    expect(frameAndRing.helpText).toContain(
      'QP assumes no responsibility or liability for wafers shipped using this method.',
    );
  });
});
