// Verifies the forward migration for #228 publishes wafer-prep matching the
// current module seed.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { updateFormSchemaInput } from '@/lib/forms/validation';
import { migratedModules } from './bgaMigrationRows';

const MIGRATION = '20261216122000_premium_wafer_arrival_notice';
const SLUGS = ['wafer-prep'];
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${MIGRATION}.sql`), 'utf8');
const rows = migratedModules(sql);

// wafer-prep was later republished by 20261216124000_frame_and_ring_liability_disclaimer
// (checked in frameAndRingLiabilityMigration.test.ts). Keep verifying the
// historical migration stays parseable and valid.
describe(MIGRATION, () => {
  it('publishes every module changed by #228', () => {
    expect(rows.map((row) => row.slug)).toEqual(SLUGS);
  });

  it.each(SLUGS)('%s is a valid module schema', (slug) => {
    const row = rows.find((candidate) => candidate.slug === slug)!;
    const { name, description, steps } = row;
    expect(() => updateFormSchemaInput.parse({ name, description, steps })).not.toThrow();
  });
});
