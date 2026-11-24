// The module rules migration copies the seed rules into existing databases.
// Its rows must equal the rules in the seeds, or hosted and fresh databases
// would check different rules.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';

// Each migration sets whole step rule lists; a later one replaces an earlier row.
const MIGRATIONS = [
  '20261118130000_build_sheet_module_rules',
  '20261119130000_build_sheet_quantity_rules',
  '20261124130000_build_sheet_sealing_goto_field',
];
const sqls = MIGRATIONS.map((name) =>
  readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${name}.sql`), 'utf8'),
);
const ROW = /\('([a-z-]+)', '([a-z_]+)', '((?:[^']|'')*)'::jsonb\)/g;

function migrationRows(): Record<string, unknown> {
  return Object.fromEntries(
    sqls.flatMap((sql) => [...sql.matchAll(ROW)]).map(([, slug, stepId, json]) => [`${slug}/${stepId}`, JSON.parse(json.replace(/''/g, "'"))]),
  );
}

function seedRules(): Record<string, unknown> {
  return Object.fromEntries(
    BUILD_SHEET_MODULES.flatMap((m) => m.steps.filter((s) => s.rules).map((s) => [`${m.slug}/${s.id}`, s.rules])),
  );
}

describe('module rules migrations (20261118130000, 20261119130000)', () => {
  it('sets exactly the rules the module seeds carry', () => {
    expect(Object.keys(seedRules()).length).toBeGreaterThan(0);
    expect(migrationRows()).toEqual(seedRules());
  });
});
