// The #230 migration adds the seed's internal Backgrind field to an existing
// wafer-prep module; its row must equal the seed.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { waferPrep } from '@/lib/flows/modules/waferPrep';

const sql = readFileSync(
  resolve(import.meta.dirname, '../../../../supabase/migrations/20261123120000_backgrind_internal_fields.sql'),
  'utf8',
);
const ROW = /\('wafer-prep', '([a-z_]+)', '((?:[^']|'')*)'::jsonb\)/g;

describe('20261123120000_backgrind_internal_fields', () => {
  it('adds exactly the internal fields of the wafer-prep seed', () => {
    const rows = [...sql.matchAll(ROW)].map(([, stepId, json]) => ({
      stepId, field: JSON.parse(json.replace(/''/g, "'")),
    }));
    const seed = waferPrep.steps.flatMap((s) =>
      s.fields.filter((f) => f.internal).map((field) => ({ stepId: s.id, field })),
    );
    expect(seed).toHaveLength(1);
    expect(rows).toEqual(seed);
  });
});
