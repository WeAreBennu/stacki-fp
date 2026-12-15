// Verifies the forward migration for #286 publishes overmold-package matching
// the current module seed.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261215133000_overmold_body_thickness_disclaimer';
const SLUGS = ['overmold-package'];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

describe(MIGRATION, () => {
  it('publishes every module changed by #286', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(SLUGS)('%s equals its seed and is a valid module', (slug) => {
    const row = rows.find((candidate) => candidate.slug === slug)!;
    const seed = BUILD_SHEET_MODULES.find((module) => module.slug === slug)!;
    const { name, description, steps } = JSON.parse(JSON.stringify(seed));
    expect(row).toEqual({ slug, name, description, steps });
    expect(() => updateFormSchemaInput.parse({ name, description, steps: row.steps })).not.toThrow();
  });
});
