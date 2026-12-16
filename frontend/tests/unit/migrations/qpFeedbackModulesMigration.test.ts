// Hosted databases get their questions from migrations, not from the seeds.
// When one of these modules changes in code, this fails until a new migration
// publishes the change; point the test at that migration.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261215120000_publish_qp_feedback_modules';
const SLUGS = [
  'shared-start', 'wafer-prep', 'die-info', 'standard-package', 'overmold-package',
  'bga-package', 'wire-bond', 'standard-sealing', 'marking', 'shared-ending',
];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

// Republished later; checked in quoteStageOptionalFieldsMigration.test.ts,
// overmoldBodyThicknessDisclaimerMigration.test.ts, and
// frameAndRingLiabilityMigration.test.ts.
const SUPERSEDED = new Set(['shared-start', 'wafer-prep', 'overmold-package', 'shared-ending']);
const ACTIVE_SLUGS = SLUGS.filter((slug) => !SUPERSEDED.has(slug));

describe(MIGRATION, () => {
  it('publishes every module changed by the QP feedback', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(ACTIVE_SLUGS)('%s equals its seed and is a valid module', (slug) => {
    const row = rows.find((candidate) => candidate.slug === slug)!;
    const seed = BUILD_SHEET_MODULES.find((module) => module.slug === slug)!;
    const { name, description, steps } = JSON.parse(JSON.stringify(seed));
    expect(row).toEqual({ slug, name, description, steps });
    expect(() => updateFormSchemaInput.parse({ name, description, steps: row.steps })).not.toThrow();
  });
});
