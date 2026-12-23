// Hosted databases get their questions from migrations, not from the seeds.
// When one of these modules changes in code, this fails until a new migration
// publishes the change; point the test at that migration.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261222120000_qa_batch_7_modules';
const SLUGS = [
  'shared-start', 'furnished-materials', 'wafer-prep', 'die-info', 'standard-package', 'wire-bond',
  'standard-sealing', 'overmold-package', 'bga-package', 'bga-sealing', 'shared-ending',
];
// Republished later by 20261223120000_qa_batch_8_modules and
// 20261223180000_qp_call_modules (checked against the seeds in their tests).
const REPUBLISHED = ['wafer-prep', 'die-info', 'standard-package', 'standard-sealing'];
const CURRENT = SLUGS.filter((slug) => !REPUBLISHED.includes(slug));
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

describe(MIGRATION, () => {
  it('publishes every module changed by QA batch 7', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(REPUBLISHED)('%s is a valid module schema', (slug) => {
    const { name, description, steps } = rows.find((candidate) => candidate.slug === slug)!;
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
