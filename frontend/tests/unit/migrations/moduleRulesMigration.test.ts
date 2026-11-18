// The module rules migration copies the seed rules into existing databases.
// Its rows must equal the rules in the seeds, or hosted and fresh databases
// would check different rules.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';

const sql = readFileSync(
  resolve(import.meta.dirname, '../../../../supabase/migrations/20261118130000_build_sheet_module_rules.sql'),
  'utf8',
);
const ROW = /\('([a-z-]+)', '([a-z_]+)', '((?:[^']|'')*)'::jsonb\)/g;

function migrationRows(): Record<string, unknown> {
  return Object.fromEntries(
    [...sql.matchAll(ROW)].map(([, slug, stepId, json]) => [`${slug}/${stepId}`, JSON.parse(json.replace(/''/g, "'"))]),
  );
}

function seedRules(): Record<string, unknown> {
  return Object.fromEntries(
    BUILD_SHEET_MODULES.flatMap((m) => m.steps.filter((s) => s.rules).map((s) => [`${m.slug}/${s.id}`, s.rules])),
  );
}

describe('20261118130000_build_sheet_module_rules', () => {
  it('sets exactly the rules the module seeds carry', () => {
    expect(Object.keys(seedRules()).length).toBeGreaterThan(0);
    expect(migrationRows()).toEqual(seedRules());
  });
});
