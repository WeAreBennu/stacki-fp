// The module rules migration copies the seed rules into existing databases.
// Its rows must equal the rules in the seeds, or hosted and fresh databases
// would check different rules.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { BUILD_SHEET_MODULES } from '@/lib/flows/modules';
import { migratedModules } from './bgaMigrationRows';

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

// The #250 migration replaces whole modules later, with the rules their steps carry.
function replacedModuleRules(): Record<string, unknown> {
  return Object.fromEntries(
    migratedModules().flatMap((m) => m.steps.filter((s) => s.rules).map((s) => [`${m.slug}/${s.id}`, s.rules])),
  );
}

function migrationRows(): Record<string, unknown> {
  const replaced = new Set(migratedModules().map((m) => m.slug));
  const ruleRows = sqls.flatMap((sql) => [...sql.matchAll(ROW)])
    .filter(([, slug]) => !replaced.has(slug))
    .map(([, slug, stepId, json]) => [`${slug}/${stepId}`, JSON.parse(json.replace(/''/g, "'"))]);
  return { ...Object.fromEntries(ruleRows), ...replacedModuleRules() };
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
