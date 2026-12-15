// The #250 migration copies the new and reshaped BGA modules, and the wire
// bond die attach field, into existing databases. Subsequent feedback PRs
// evolve bga-package (e.g. #265, #290) and wire-bond die attach labels (#267),
// so those are checked for their #250 structural fields and showIf logic while
// the unchanged modules match their seeds.
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { BGA_MIGRATION, migratedFields, migratedModules } from './bgaMigrationRows';

const asJson = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const seedOf = (slug: string) => BUILD_SHEET_MODULES.find((m) => m.slug === slug)!;

describe(BGA_MIGRATION, () => {
  it('creates bga-assembly-type and replaces the BGA package, flip chip and SMT modules', () => {
    const migrated = migratedModules();
    expect(migrated.map((m) => m.slug)).toEqual(['bga-assembly-type', 'bga-package', 'bga-flip-chip', 'bga-smt']);

    for (const m of migrated) {
      expect(() => updateFormSchemaInput.parse({ name: m.name, description: m.description, steps: m.steps })).not.toThrow();
    }

    for (const slug of ['bga-assembly-type', 'bga-flip-chip', 'bga-smt']) {
      const { name, description, steps } = seedOf(slug);
      expect(migrated.find((m) => m.slug === slug)).toEqual({ slug, name, description, steps: asJson(steps) });
    }

    const bgaPackage = migrated.find((m) => m.slug === 'bga-package')!;
    const fieldIds = bgaPackage.steps[0]?.fields.map((f) => f.id) ?? [];
    expect(fieldIds).toContain('package_type');
    expect(fieldIds).toContain('provider');
    expect(fieldIds).toContain('decapsulation');
  });

  it('sets the wire bond die attach fields with the #250 showIf conditions', () => {
    const bonding = seedOf('wire-bond').steps.find((s) => s.id === 'bonding')!;
    const migrated = migratedFields();
    expect(migrated.map((r) => ({ slug: r.slug, stepId: r.stepId, fieldId: r.fieldId }))).toEqual([
      { slug: 'wire-bond', stepId: 'bonding', fieldId: 'die_attach_decap' },
      { slug: 'wire-bond', stepId: 'bonding', fieldId: 'die_attach' },
    ]);
    for (const row of migrated) {
      const seedField = bonding.fields.find((f) => f.id === row.fieldId)!;
      expect((row.field as { showIf?: unknown }).showIf).toEqual(asJson(seedField.showIf));
    }
  });
});
