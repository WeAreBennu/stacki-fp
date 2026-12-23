// Hosted databases get their questions from migrations, not from the seeds.
// When one of these modules changes in code, this fails until a new migration
// publishes the change; point the test at that migration.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261223120000_qa_batch_8_modules';
const SLUGS = ['wafer-prep', 'standard-package', 'standard-sealing', 'marking'];
// wafer-prep was later republished by 20261223180000_qp_call_modules
// (checked against the seed in qpCallModulesMigration.test.ts).
const CURRENT = SLUGS.filter((slug) => slug !== 'wafer-prep');
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

describe(MIGRATION, () => {
  it('publishes every module changed by QA batch 8', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it('wafer-prep is a valid module schema', () => {
    const { name, description, steps } = rows.find((candidate) => candidate.slug === 'wafer-prep')!;
    expect(() => updateFormSchemaInput.parse({ name, description, steps })).not.toThrow();
  });

  it.each(CURRENT)('%s equals its seed and is a valid module', (slug) => {
    const row = rows.find((candidate) => candidate.slug === slug)!;
    const seed = BUILD_SHEET_MODULES.find((module) => module.slug === slug)!;
    const { name, description, steps } = JSON.parse(JSON.stringify(seed));
    expect(row).toEqual({ slug, name, description, steps });
    expect(updateFormSchemaInput.parse({ name, description, steps: row.steps }).steps).toEqual(steps);
  });
});
