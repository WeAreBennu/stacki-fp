// The seeded module content must match the flow definition: every slug the
// flow names exists, saves through the builder's schema, keeps the guarded
// fields, and every cross-section reference points at a guarded field.
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';
import { checkFlowGuard, scopedRefsOf } from '@/lib/flows/flowGuard';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import type { ModuleSeed } from '@/lib/flows/types';

const seedBySlug = new Map(BUILD_SHEET_MODULES.map((m) => [m.slug, m]));

function hasField(seed: ModuleSeed | undefined, stepId: string, fieldId: string): boolean {
  return !!seed?.steps.find((s) => s.id === stepId)?.fields.some((f) => f.id === fieldId);
}

describe('BUILD_SHEET_MODULES', () => {
  it('has exactly the flow module slugs, in flow order', () => {
    expect(BUILD_SHEET_MODULES.map((m) => m.slug)).toEqual(moduleSlugsOf(BUILD_SHEET_FLOW));
  });

  it.each(BUILD_SHEET_MODULES.map((m) => [m.slug, m] as const))('%s passes the builder schema', (_slug, m) => {
    expect(() => updateFormSchemaInput.parse({ name: m.name, description: m.description, steps: m.steps })).not.toThrow();
  });

  it.each(BUILD_SHEET_MODULES.map((m) => [m.slug, m] as const))('%s keeps every guarded field', (_slug, m) => {
    expect(checkFlowGuard(BUILD_SHEET_FLOW, m.slug, m.steps)).toEqual([]);
  });

  it('guards every existing target of a cross-section reference', () => {
    const guarded = new Set(BUILD_SHEET_FLOW.guarded.map((g) => `${g.module}/${g.stepId}.${g.fieldId}`));
    for (const ref of scopedRefsOf(BUILD_SHEET_FLOW, BUILD_SHEET_MODULES)) {
      const existing = ref.targets.filter((t) => hasField(seedBySlug.get(t.module), t.stepId, t.fieldId));
      expect(existing.length, `${ref.from}: ${ref.ref}`).toBeGreaterThan(0);
      for (const t of existing) expect(guarded, `${ref.from}: ${ref.ref}`).toContain(`${t.module}/${t.stepId}.${t.fieldId}`);
    }
  });

  it('does not ask die-info whether the die come from wafer prep', () => {
    const labels = seedBySlug.get('die-info')!.steps.flatMap((s) => s.fields.map((f) => f.label));
    expect(labels.some((l) => /wafer prep\?/i.test(l))).toBe(false);
  });
});
