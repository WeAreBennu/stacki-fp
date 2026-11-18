// The last migration to define submit_form_and_clear_draft wins. The flow
// migration replaced the 3-arg function, so a document snapshot written
// only into that older signature never reaches a submission.

import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const migrationsDir = resolve(import.meta.dirname, '../../../../supabase/migrations');

function lastSubmitFunction(): string {
  const files = readdirSync(migrationsDir).filter((name) => name.endsWith('.sql')).sort();
  let last = '';
  for (const file of files) {
    const sql = readFileSync(resolve(migrationsDir, file), 'utf8');
    const at = sql.lastIndexOf('CREATE FUNCTION submit_form_and_clear_draft');
    if (at !== -1) last = sql.slice(at);
  }
  return last;
}

describe('submit_form_and_clear_draft after every migration', () => {
  it('snapshots document fields and still records the flow pins', () => {
    const fn = lastSubmitFunction();

    expect(fn).toContain('p_module_revisions JSONB');
    expect(fn).toContain('p_flow_version INTEGER');
    expect(fn).toContain('module_revisions');
    expect(fn).toContain('flow_version');
    expect(fn).toMatch(/SELECT document_number, document_revision/);
    expect(fn).toContain('document_number, document_revision');
    expect(fn).not.toContain('p_document_number');
  });

  it('stores the rule warnings the server passes, defaulting to none', () => {
    const fn = lastSubmitFunction();

    expect(fn).toContain("p_rule_warnings JSONB DEFAULT '[]'::jsonb");
    expect(fn).toContain('rule_warnings');
    expect(fn).toContain('SET search_path = public');
  });
});
