// Unit tests for flow drafts: reads and saves keep the pins a draft started with.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { getFlowDraft, replaceFlowDraft, saveFlowDraft } from '@/lib/flows/flowDrafts';
import { queryChain } from './supabaseChain';

const mockSupabase = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

const position = { section: 'start' as const, step: 0 };
const answers = {
  start: {},
  services: { waferPrep: false },
  furnished: {},
  waferPrep: null,
  builds: [],
  ending: {},
} as any;

const existing = {
  form_id: 'flow-1',
  user_id: 'user-1',
  data: answers,
  module_revisions: { 'die-info': 1 },
  flow_version: 1,
  flow_position: position,
  last_saved_at: '2026-01-01T00:00:00Z',
};

describe('getFlowDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the draft for the form and user', async () => {
    const chain = queryChain({ data: existing });
    mockSupabase.from.mockReturnValueOnce(chain);

    expect(await getFlowDraft('flow-1', 'user-1')).toEqual(existing);
    expect(mockSupabase.from).toHaveBeenCalledWith('form_drafts');
    expect(chain.eq).toHaveBeenCalledWith('form_id', 'flow-1');
    expect(chain.eq).toHaveBeenCalledWith('user_id', 'user-1');
  });

  it('returns null when there is no draft', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: null }));

    expect(await getFlowDraft('flow-1', 'user-1')).toBeNull();
  });

  it('throws on query errors', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ error: { message: 'db down' } }));

    await expect(getFlowDraft('flow-1', 'user-1')).rejects.toThrow('db down');
  });
});

describe('saveFlowDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('keeps the pins and flow version of an existing draft', async () => {
    const read = queryChain({ data: existing });
    const write = queryChain({ data: { ...existing, data: answers } });
    mockSupabase.from.mockReturnValueOnce(read).mockReturnValueOnce(write);

    await saveFlowDraft({
      formId: 'flow-1',
      userId: 'user-1',
      data: answers,
      position,
      pins: { 'die-info': 2 },
      flowVersion: 1,
    });

    const [payload, options] = (write.upsert as any).mock.calls[0];
    expect(payload).toMatchObject({
      form_id: 'flow-1',
      user_id: 'user-1',
      module_revisions: { 'die-info': 1 },
      flow_version: 1,
      flow_position: position,
      current_step: 0,
      completed_steps: [],
    });
    expect(options).toEqual({ onConflict: 'form_id,user_id' });
  });

  it('re-pins a draft from an older flow version to the given revisions (#250)', async () => {
    const write = queryChain({ data: existing });
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: existing })).mockReturnValueOnce(write);

    await saveFlowDraft({
      formId: 'flow-1', userId: 'user-1', data: answers, position, pins: { 'die-info': 2 }, flowVersion: 2,
    });

    expect((write.upsert as any).mock.calls[0][0]).toMatchObject({
      module_revisions: { 'die-info': 2 },
      flow_version: 2,
    });
  });

  it('pins the given revisions when there is no draft yet', async () => {
    const write = queryChain({ data: existing });
    mockSupabase.from
      .mockReturnValueOnce(queryChain({ data: null }))
      .mockReturnValueOnce(write);

    const saved = await saveFlowDraft({
      formId: 'flow-1',
      userId: 'user-1',
      data: answers,
      position,
      pins: { 'die-info': 2 },
      flowVersion: 1,
    });

    expect((write.upsert as any).mock.calls[0][0]).toMatchObject({
      module_revisions: { 'die-info': 2 },
      flow_version: 1,
    });
    expect(saved).toEqual(existing);
  });

  it('throws when the upsert fails', async () => {
    mockSupabase.from
      .mockReturnValueOnce(queryChain({ data: null }))
      .mockReturnValueOnce(queryChain({ error: { message: 'write failed' } }));

    await expect(
      saveFlowDraft({
        formId: 'flow-1',
        userId: 'user-1',
        data: answers,
        position,
        pins: {},
        flowVersion: 1,
      }),
    ).rejects.toThrow('write failed');
  });
});

describe('replaceFlowDraft', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('writes the given pins over an existing draft without reading it', async () => {
    const write = queryChain({ data: existing });
    mockSupabase.from.mockReturnValueOnce(write);

    await replaceFlowDraft({
      formId: 'flow-1', userId: 'user-1', data: answers, position, pins: { 'die-info': 9 }, flowVersion: 1,
    });

    expect(mockSupabase.from).toHaveBeenCalledTimes(1);
    expect((write.upsert as any).mock.calls[0][0]).toMatchObject({
      module_revisions: { 'die-info': 9 },
      flow_version: 1,
      flow_position: position,
    });
  });
});
