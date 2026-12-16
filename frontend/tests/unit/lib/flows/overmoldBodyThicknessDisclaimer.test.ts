import { describe, it, expect } from 'vitest';
import { overmoldPackage } from '@/lib/flows/modules/overmoldPackage';

describe('Issue #286: Overmold Other package body thickness disclaimer', () => {
  it('shows a disclaimer on body_thickness_other that additional costs or lead time may be required', () => {
    const pkg = overmoldPackage.steps.find((s) => s.id === 'package')!;
    const other = pkg.fields.find((f) => f.id === 'body_thickness_other')!;
    expect(other.helpText).toMatch(/additional costs/i);
    expect(other.helpText).toMatch(/lead time|time/i);
  });
});
