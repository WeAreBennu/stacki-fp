// The #250 migration copies the new and reshaped BGA modules, and the wire
// bond die attach field, into existing databases; its rows must equal the seeds.
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { BGA_MIGRATION, migratedFields, migratedModules } from './bgaMigrationRows';

const asJson = <T>(value: T): T => JSON.parse(JSON.stringify(value));
const seedOf = (slug: string) => BUILD_SHEET_MODULES.find((m) => m.slug === slug)!;

describe(BGA_MIGRATION, () => {
  it('creates bga-assembly-type and replaces the BGA package, flip chip and SMT modules with their seeds', () => {
    const slugs = ['bga-assembly-type', 'bga-package', 'bga-flip-chip', 'bga-smt'];
    const seeds = slugs.map((slug) => {
      const { name, description, steps } = seedOf(slug);
      return { slug, name, description, steps: asJson(steps) };
    });
    expect(migratedModules()).toEqual(seeds);
  });

  it('sets the wire bond die attach fields of the seed', () => {
    const bonding = seedOf('wire-bond').steps.find((s) => s.id === 'bonding')!;
    const rows = ['die_attach_decap', 'die_attach'].map((fieldId) => ({
      slug: 'wire-bond', stepId: 'bonding', fieldId, field: asJson(bonding.fields.find((f) => f.id === fieldId)),
    }));
    expect(migratedFields()).toEqual(rows);
  });
});
