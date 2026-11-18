// The die-info link migration copies the seed's linked field definitions
// into existing databases; its rows must equal the seed.
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { dieInfo } from '@/lib/flows/modules/dieInfo';

const sql = readFileSync(
  resolve(import.meta.dirname, '../../../../supabase/migrations/20261118150000_link_die_info_to_wafer_prep.sql'),
  'utf8',
);
const ROW = /\('die-info', '([a-z_]+)', '([a-z_]+)', '((?:[^']|'')*)'::jsonb\)/g;

describe('20261118150000_link_die_info_to_wafer_prep', () => {
  it('sets exactly the linked fields of the die-info seed', () => {
    const rows = [...sql.matchAll(ROW)].map(([, stepId, fieldId, json]) => ({
      stepId, fieldId, field: JSON.parse(json.replace(/''/g, "'")),
    }));
    const seed = dieInfo.steps.flatMap((s) =>
      s.fields.filter((f) => f.linkedTo).map((field) => ({ stepId: s.id, fieldId: field.id, field })),
    );
    expect(seed).toHaveLength(3);
    expect(rows).toEqual(seed);
  });
});
