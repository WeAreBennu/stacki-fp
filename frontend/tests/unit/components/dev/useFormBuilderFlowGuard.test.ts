import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';
import { useFormBuilder } from '@/components/dev/useFormBuilder';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'test-token' } },
      }),
    },
  },
}));

vi.mock('@/lib/db/authFetch', () => ({
  authFetch: vi.fn(),
}));

import { authFetch } from '@/lib/db/authFetch';

global.fetch = vi.fn();

const option = (value: string) => ({ value, label: value });

// A module whose package step lacks assembly_type, which the flow reads.
const brokenModule: any = {
  id: 'mod-1',
  slug: 'bga-package',
  kind: 'module',
  name: 'BGA Package',
  description: '',
  version: 1,
  created_at: '2026-01-01T00:00:00Z',
  updated_at: '2026-01-01T00:00:00Z',
  created_by: 'dev-1',
  steps: [
    {
      id: 'package',
      title: 'Package',
      description: '',
      fields: [
        { id: 'provider', type: 'radio', label: 'Provider', options: [option('qp'), option('customer')] },
        { id: 'decapsulation', type: 'radio', label: 'Decap', options: [option('yes'), option('no')] },
      ],
    },
  ],
};

const intactModule: any = {
  ...brokenModule,
  steps: [
    {
      id: 'package',
      title: 'Package',
      description: '',
      fields: [
        { id: 'assembly_type', type: 'checkbox', label: 'Assembly', options: [option('wire_bond'), option('flip_chip'), option('smt')] },
        ...brokenModule.steps[0].fields,
      ],
    },
  ],
};

const loadModule = (schema: unknown) => {
  vi.mocked(authFetch).mockResolvedValue({ ok: true, json: async () => schema } as any);
};

describe('useFormBuilder kind and flow guard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.mocked(global.fetch).mockReset();
    window.location.href = '';
  });

  it('creates a module with kind module when started as a module', async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: true, json: async () => ({ slug: 'new-module' }) } as any);

    const { result } = renderHook(() => useFormBuilder(undefined, 'module'));
    act(() => result.current.setName('New Module'));
    await act(async () => {
      await result.current.saveForm();
    });

    const [url, options] = vi.mocked(global.fetch).mock.calls[0] as any[];
    expect(url).toBe('/api/forms/create');
    expect(JSON.parse(options.body).kind).toBe('module');
  });

  it('keeps a plain form as kind form by default', async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: true, json: async () => ({ slug: 'plain' }) } as any);

    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('Plain'));
    await act(async () => {
      await result.current.saveForm();
    });

    const [, options] = vi.mocked(global.fetch).mock.calls[0] as any[];
    expect(JSON.parse(options.body).kind).toBe('form');
  });

  it('blocks saving a module that removes a field the flow depends on, with no request', async () => {
    loadModule(brokenModule);
    const { result } = renderHook(() => useFormBuilder('mod-1'));
    await waitFor(() => expect(result.current.name).toBe('BGA Package'));

    await act(async () => {
      await result.current.saveForm();
    });

    expect(global.fetch).not.toHaveBeenCalled();
    expect(result.current.error).toContain('Used by the build sheet flow: Assembly type (package.assembly_type)');
  });

  it('saves a module that keeps every field the flow depends on', async () => {
    loadModule(intactModule);
    vi.mocked(global.fetch).mockResolvedValue({ ok: true, json: async () => ({}) } as any);
    const { result } = renderHook(() => useFormBuilder('mod-1'));
    await waitFor(() => expect(result.current.name).toBe('BGA Package'));

    await act(async () => {
      await result.current.saveForm();
    });

    const [url, options] = vi.mocked(global.fetch).mock.calls[0] as any[];
    expect(url).toBe('/api/forms/mod-1/update');
    expect(options.method).toBe('PUT');
    expect(result.current.error).toBeNull();
  });

  it('does not run the flow guard on an ordinary form', async () => {
    loadModule({ ...brokenModule, kind: 'form', slug: 'bga-package' });
    vi.mocked(global.fetch).mockResolvedValue({ ok: true, json: async () => ({}) } as any);
    const { result } = renderHook(() => useFormBuilder('mod-1'));
    await waitFor(() => expect(result.current.name).toBe('BGA Package'));

    await act(async () => {
      await result.current.saveForm();
    });

    expect(global.fetch).toHaveBeenCalled();
  });

  it('shows the server error message from a rejected save', async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: false, json: async () => ({ error: 'Slug is taken' }) } as any);
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('Taken'));
    await act(async () => {
      await result.current.saveForm();
    });
    expect(result.current.error).toBe('Slug is taken');
  });

  it('falls back to the generic message when the rejection has no error text', async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: false, json: async () => ({ error: 42 }) } as any);
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('Odd'));
    await act(async () => {
      await result.current.saveForm();
    });
    expect(result.current.error).toBe('Failed to save form');
  });

  it('falls back to the generic message when the rejection body is not JSON', async () => {
    vi.mocked(global.fetch).mockResolvedValue({
      ok: false,
      json: () => Promise.reject(new SyntaxError('bad json')),
    } as any);
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('Broken'));
    await act(async () => {
      await result.current.saveForm();
    });
    expect(result.current.error).toBe('Failed to save form');
  });
});
