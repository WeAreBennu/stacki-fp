// Verifies the forward migration for #263 publishes shared-start and
// shared-ending matching the current module seeds.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261215130000_quote_stage_optional_fields';
const SLUGS = ['shared-start', 'shared-ending'];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

describe(MIGRATION, () => {
  it('publishes every module changed by #263', () => {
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
