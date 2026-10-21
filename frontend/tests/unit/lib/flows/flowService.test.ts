// Unit tests for flowService: flow and module lookups and pinned module loading.
import { describe, it, expect, beforeEach, vi } from 'vitest';
import {
  getFlowForm,
  moduleIdsBySlug,
  latestModuleRevisions,
  loadPinnedModules,
} from '@/lib/flows/flowService';
import { MissingModuleError, MissingRevisionError } from '@/lib/flows/flowErrors';
import { getFormSchemaVersion } from '@/lib/forms/formSchemaVersions';
import { queryChain } from './supabaseChain';

const mockSupabase = vi.hoisted(() => ({ from: vi.fn() }));

vi.mock('@/lib/db/supabase', () => ({
  createServerClient: () => mockSupabase,
}));

vi.mock('@/lib/audit/auditService', () => ({
  createAuditLogEntry: vi.fn(),
}));

vi.mock('@/lib/forms/formSchemaVersions', () => ({
  getFormSchemaVersion: vi.fn(),
}));

const flowRow = {
  id: 'flow-1',
  name: 'Build sheet',
  slug: 'build-sheet',
  description: null,
  version: 1,
  kind: 'flow',
  schema: { steps: [] },
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'user-1',
};

describe('getFlowForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('returns the mapped flow row for the slug', async () => {
    const chain = queryChain({ data: flowRow });
    mockSupabase.from.mockReturnValueOnce(chain);

    const form = await getFlowForm();

    expect(mockSupabase.from).toHaveBeenCalledWith('form_schemas');
    expect(chain.eq).toHaveBeenCalledWith('slug', 'build-sheet');
    expect(chain.eq).toHaveBeenCalledWith('kind', 'flow');
    expect(chain.is).toHaveBeenCalledWith('deleted_at', null);
    expect(form).toMatchObject({ id: 'flow-1', kind: 'flow', steps: [] });
  });

  it('returns null when no flow exists', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: null }));

    expect(await getFlowForm('missing')).toBeNull();
  });

  it('throws on query errors', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ error: { message: 'db down' } }));

    await expect(getFlowForm()).rejects.toThrow('db down');
  });
});

describe('moduleIdsBySlug', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('maps each module slug to its form id', async () => {
    const chain = queryChain({
      data: [
        { id: 'm-1', slug: 'die-info' },
        { id: 'm-2', slug: 'marking' },
      ],
    });
    mockSupabase.from.mockReturnValueOnce(chain);

    const ids = await moduleIdsBySlug(['die-info', 'marking']);

    expect(chain.eq).toHaveBeenCalledWith('kind', 'module');
    expect(chain.in).toHaveBeenCalledWith('slug', ['die-info', 'marking']);
    expect(ids).toEqual({ 'die-info': 'm-1', marking: 'm-2' });
  });

  it('throws MissingModuleError for a slug that is not a live module', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }));

    await expect(moduleIdsBySlug(['die-info', 'marking'])).rejects.toBeInstanceOf(MissingModuleError);
  });

  it('returns no ids when the query returns no rows', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: null }));

    expect(await moduleIdsBySlug([])).toEqual({});
  });

  it('throws on query errors', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ error: { message: 'db down' } }));

    await expect(moduleIdsBySlug(['die-info'])).rejects.toThrow('db down');
  });
});

describe('latestModuleRevisions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('pins each module to its highest revision', async () => {
    mockSupabase.from
      .mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }))
      .mockReturnValueOnce(
        queryChain({
          data: [
            { form_schema_id: 'm-1', revision: 1 },
            { form_schema_id: 'm-1', revision: 3 },
            { form_schema_id: 'm-1', revision: 2 },
          ],
        }),
      );

    const pins = await latestModuleRevisions(['die-info']);

    expect(pins).toEqual({ 'die-info': 3 });
  });

  it('throws MissingRevisionError when a module has no revisions', async () => {
    mockSupabase.from
      .mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }))
      .mockReturnValueOnce(queryChain({ data: [] }));

    await expect(latestModuleRevisions(['die-info'])).rejects.toBeInstanceOf(MissingRevisionError);
  });

  it('ignores revision rows for ids outside the requested modules', async () => {
    mockSupabase.from
      .mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }))
      .mockReturnValueOnce(
        queryChain({
          data: [
            { form_schema_id: 'm-1', revision: 1 },
            { form_schema_id: 'other', revision: 7 },
          ],
        }),
      );

    expect(await latestModuleRevisions(['die-info'])).toEqual({ 'die-info': 1 });
  });

  it('throws MissingRevisionError when the revision query returns no rows', async () => {
    mockSupabase.from
      .mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }))
      .mockReturnValueOnce(queryChain({ data: null }));

    await expect(latestModuleRevisions(['die-info'])).rejects.toBeInstanceOf(MissingRevisionError);
  });

  it('throws on revision query errors', async () => {
    mockSupabase.from
      .mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }))
      .mockReturnValueOnce(queryChain({ error: { message: 'versions down' } }));

    await expect(latestModuleRevisions(['die-info'])).rejects.toThrow('versions down');
  });
});

describe('loadPinnedModules', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads each pinned revision into a module schema', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }));
    vi.mocked(getFormSchemaVersion).mockResolvedValueOnce({
      name: 'Die info',
      steps: [{ id: 'step', title: 'Step', fields: [] }],
    } as any);

    const modules = await loadPinnedModules({ 'die-info': 2 });

    expect(getFormSchemaVersion).toHaveBeenCalledWith('m-1', 2);
    expect(modules).toEqual({
      'die-info': {
        slug: 'die-info',
        name: 'Die info',
        revision: 2,
        steps: [{ id: 'step', title: 'Step', fields: [] }],
      },
    });
  });

  it('throws MissingRevisionError when the pinned revision does not exist', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: [{ id: 'm-1', slug: 'die-info' }] }));
    vi.mocked(getFormSchemaVersion).mockResolvedValueOnce(null);

    await expect(loadPinnedModules({ 'die-info': 9 })).rejects.toThrow(MissingRevisionError);
  });

  it('throws MissingRevisionError when the pinned slug is no longer a live module', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ data: [] }));

    const error = await loadPinnedModules({ 'die-info': 2 }).catch((e) => e);

    expect(error).toBeInstanceOf(MissingRevisionError);
    expect(error).toMatchObject({ slug: 'die-info', revision: 2 });
  });

  it('rethrows unrelated errors from the module lookup', async () => {
    mockSupabase.from.mockReturnValueOnce(queryChain({ error: { message: 'db down' } }));

    await expect(loadPinnedModules({ 'die-info': 2 })).rejects.toThrow('db down');
  });
});
