// Hosted databases get their questions from migrations, not from the seeds.
// When one of these modules changes in code, this fails until a new migration
// publishes the change; point the test at that migration.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261215140000_default_unit';
const SLUGS = ['shared-start', 'wafer-prep'];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

// Both slugs have been republished by later migrations (shared-start in
// quoteStageOptionalFieldsMigration.test.ts, wafer-prep in
// waferIdsLaterMigration.test.ts). Keep verifying the historical migration
// stays parseable and valid.
describe(MIGRATION, () => {
  it('publishes every module changed for the default unit', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(SLUGS)('%s is a valid module schema', (slug) => {
    const row = rows.find((candidate) => candidate.slug === slug)!;
    const { name, description, steps } = row;
    expect(() => updateFormSchemaInput.parse({ name, description, steps })).not.toThrow();
  });
});
