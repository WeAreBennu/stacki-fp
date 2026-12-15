// Reads the rows of the #250 migration (20261130120000), for the tests that
// keep it equal to the module seeds, and the module rows of later ones.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { FormField, FormStep } from '@/lib/forms/types';

export const BGA_MIGRATION = '20261130120000_bga_assembly_type_first';
const sql = readFileSync(resolve(import.meta.dirname, `../../../../supabase/migrations/${BGA_MIGRATION}.sql`), 'utf8');

const unquote = (s: string) => s.replace(/''/g, "'");
// A module row ends in its whole schema, which starts with {"steps".
const MODULE_ROW = /\('([a-z-]+)', '((?:[^']|'')*)', '((?:[^']|'')*)', '(\{"steps"(?:[^']|'')*)'::jsonb\)/g;
const FIELD_ROW = /\('([a-z-]+)', '([a-z_]+)', '([a-z_]+)', '((?:[^']|'')*)'::jsonb\)/g;

export interface MigratedModule { slug: string; name: string; description: string; steps: FormStep[] }
export interface MigratedField { slug: string; stepId: string; fieldId: string; field: FormField }

export function migratedModules(source: string = sql): MigratedModule[] {
  return [...source.matchAll(MODULE_ROW)].map(([, slug, name, description, schema]) => ({
    slug, name: unquote(name), description: unquote(description), steps: JSON.parse(unquote(schema)).steps,
  }));
}

export function migratedFields(): MigratedField[] {
  return [...sql.matchAll(FIELD_ROW)].map(([, slug, stepId, fieldId, json]) => ({
    slug, stepId, fieldId, field: JSON.parse(unquote(json)),
  }));
}
