// Verifies the migration that published the first QP feedback modules.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261215120000_publish_qp_feedback_modules';
const SLUGS = [
  'shared-start', 'wafer-prep', 'die-info', 'standard-package', 'overmold-package',
  'bga-package', 'wire-bond', 'standard-sealing', 'marking', 'shared-ending',
];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

// All republished later (checked against the seeds in
// qaBatch7ModulesMigration.test.ts and qaBatch8ModulesMigration.test.ts).

describe(MIGRATION, () => {
  it('publishes every module changed by the QP feedback', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(SLUGS)('%s is a valid module schema', (slug) => {
    const { name, description, steps } = rows.find((candidate) => candidate.slug === slug)!;
    expect(() => updateFormSchemaInput.parse({ name, description, steps })).not.toThrow();
  });
});
