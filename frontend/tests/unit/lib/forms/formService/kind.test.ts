// Unit tests for the form kind ('form' | 'module' | 'flow') in formService.

import { describe, it, expect, beforeEach, vi } from 'vitest';

const { from, rpc, slugTaken } = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn(), slugTaken: vi.fn() }));
vi.mock('@/lib/db/supabase', () => ({ createServerClient: () => ({ from, rpc }) }));
vi.mock('@/lib/forms/formRoutes', () => ({ slugTaken }));
vi.mock('@/lib/audit/auditService', () => ({ createAuditLogEntry: vi.fn() }));

import { getFormSchema, createFormSchema, submitForm } from '@/lib/forms/formService';

const baseRow = {
  id: 'f1', name: 'Die Info', slug: 'die-info', description: null, version: 1,
  schema: { steps: [] }, created_at: 't', updated_at: 't', created_by: 'u1',
};

function selectBuilder(result: unknown) {
  const b: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'is']) b[m] = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

function insertBuilder(result: unknown) {
  const b: Record<string, unknown> = {};
  b.insert = vi.fn(() => b);
  b.select = vi.fn(() => b);
  b.single = vi.fn(async () => result);
  return b as Record<string, ReturnType<typeof vi.fn>>;
}

const input = { name: 'Die Info', description: undefined, version: 1, steps: [], created_by: 'u1' };

describe('form kind in formService', () => {
  beforeEach(() => vi.clearAllMocks());

  it('maps a stored module kind onto the schema', async () => {
    from.mockReturnValue(selectBuilder({ data: { ...baseRow, kind: 'module' }, error: null }));
    expect((await getFormSchema('f1'))?.kind).toBe('module');
  });

  it('defaults a row without a kind to form', async () => {
    from.mockReturnValue(selectBuilder({ data: baseRow, error: null }));
    expect((await getFormSchema('f1'))?.kind).toBe('form');
  });

  it('inserts the given module kind', async () => {
    slugTaken.mockResolvedValue(false);
    const q = insertBuilder({ data: { ...baseRow, kind: 'module' }, error: null });
    from.mockReturnValue(q);
    await createFormSchema({ ...input, kind: 'module' });
    expect(q.insert).toHaveBeenCalledWith(expect.objectContaining({ kind: 'module' }));
  });

  it('inserts the form kind when none is given', async () => {
    slugTaken.mockResolvedValue(false);
    const q = insertBuilder({ data: baseRow, error: null });
    from.mockReturnValue(q);
    await createFormSchema(input);
    expect(q.insert).toHaveBeenCalledWith(expect.objectContaining({ kind: 'form' }));
  });

  it('passes module revision pins and flow version to the RPC', async () => {
    rpc.mockResolvedValue({ data: 'sub-1', error: null });
    await submitForm({
      form_id: 'f1', user_id: 'u1', data: {},
      module_revisions: { 'die-info': 2 }, flow_version: 1,
    });
    expect(rpc).toHaveBeenCalledWith('submit_form_and_clear_draft', {
      p_form_schema_id: 'f1',
      p_user_id: 'u1',
      p_form_data: {},
      p_module_revisions: { 'die-info': 2 },
      p_flow_version: 1,
      p_rule_warnings: [],
    });
  });

  it('passes the server rule warnings with a flow submission', async () => {
    rpc.mockResolvedValue({ data: 'sub-1', error: null });
    const warning = { ruleId: 'r', key: 's.f', severity: 'warning', message: 'm', section: 'start' };
    await submitForm({
      form_id: 'f1', user_id: 'u1', data: {},
      module_revisions: { 'die-info': 2 }, flow_version: 1, rule_warnings: [warning],
    });
    expect(rpc.mock.calls[0][1]).toEqual(expect.objectContaining({ p_rule_warnings: [warning] }));
  });

  it('sends only the three existing RPC params when no pins are given', async () => {
    rpc.mockResolvedValue({ data: 'sub-1', error: null });
    await submitForm({ form_id: 'f1', user_id: 'u1', data: {} });
    expect(Object.keys(rpc.mock.calls[0][1]).sort()).toEqual(['p_form_data', 'p_form_schema_id', 'p_user_id']);
  });
});
