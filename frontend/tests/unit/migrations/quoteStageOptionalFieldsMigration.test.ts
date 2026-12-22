// Verifies the forward migration for #263 publishes shared-start and
// shared-ending with valid schemas.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261216120000_quote_stage_optional_fields';
const SLUGS = ['shared-start', 'shared-ending'];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

// Republished later by 20261222120000_qa_batch_7_modules
// (checked against the seeds in qaBatch7ModulesMigration.test.ts).
describe(MIGRATION, () => {
  it('publishes every module changed by #263', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(SLUGS)('%s is a valid module schema', (slug) => {
    const { name, description, steps } = rows.find((candidate) => candidate.slug === slug)!;
    expect(() => updateFormSchemaInput.parse({ name, description, steps })).not.toThrow();
  });
});
