// Verifies the forward migration for #286 publishes overmold-package with
// a valid schema.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261216123000_overmold_body_thickness_disclaimer';
const SLUGS = ['overmold-package'];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

// Republished later by 20261222120000_qa_batch_7_modules
// (checked against the seeds in qaBatch7ModulesMigration.test.ts).
describe(MIGRATION, () => {
  it('publishes every module changed by #286', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(SLUGS)('%s is a valid module schema', (slug) => {
    const { name, description, steps } = rows.find((candidate) => candidate.slug === slug)!;
    expect(() => updateFormSchemaInput.parse({ name, description, steps })).not.toThrow();
  });
});
