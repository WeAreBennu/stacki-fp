import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const getSessionMock = vi.fn();
vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: (...args: unknown[]) => getSessionMock(...args),
    },
  },
}));

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

import { useFormBuilder } from '@/components/dev/useFormBuilder';

const signedIn = { data: { session: { access_token: 'tok-1' } } };
const signedOut = { data: { session: null } };

describe('useFormBuilder (coverage)', () => {
  const fetchMock = vi.fn();

  beforeEach(() => {
    getSessionMock.mockReset().mockResolvedValue(signedIn);
    authFetchMock.mockReset();
    fetchMock.mockReset();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('loads an existing form into state', async () => {
    authFetchMock.mockResolvedValue({
      ok: true,
      json: async () => ({ name: 'Loaded', description: null, steps: [{ id: 's1', title: 'T', description: '', fields: [] }] }),
    });
    const { result } = renderHook(() => useFormBuilder('form-9'));
    await waitFor(() => expect(result.current.name).toBe('Loaded'));
    expect(authFetchMock).toHaveBeenCalledWith('/api/forms/form-9');
    expect(result.current.description).toBe('');
    expect(result.current.steps).toHaveLength(1);
    expect(result.current.error).toBeNull();
  });

  it('reports a load failure when the server rejects the request', async () => {
    authFetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    const { result } = renderHook(() => useFormBuilder('form-9'));
    await waitFor(() => expect(result.current.error).toBe('Failed to load form'));
  });

  it('reports a generic load failure when a non-Error is thrown', async () => {
    authFetchMock.mockRejectedValue('oops');
    const { result } = renderHook(() => useFormBuilder('form-9'));
    await waitFor(() => expect(result.current.error).toBe('Failed to load form'));
  });

  it('starts a new form with one empty step', () => {
    const { result } = renderHook(() => useFormBuilder());
    expect(result.current.steps).toHaveLength(1);
    expect(result.current.steps[0]).toMatchObject({ title: 'Step 1', fields: [] });
    expect(authFetchMock).not.toHaveBeenCalled();
  });

  it('requires a name before saving', async () => {
    const { result } = renderHook(() => useFormBuilder());
    let ok = true;
    await act(async () => {
      ok = await result.current.saveForm();
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe('Form name is required');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('requires at least one step before saving', async () => {
    const { result } = renderHook(() => useFormBuilder());
    act(() => {
      result.current.setName('Named');
      result.current.setSteps([]);
    });
    await act(async () => {
      await result.current.saveForm();
    });
    expect(result.current.error).toBe('At least one step is required');
  });

  it('refuses to save duplicate field ids', async () => {
    const { result } = renderHook(() => useFormBuilder());
    act(() => {
      result.current.setName('Named');
      result.current.setSteps([
        { id: 's1', title: 'A', description: '', fields: [{ id: 'dup' }, { id: 'dup' }] } as never,
      ]);
    });
    await act(async () => {
      await result.current.saveForm();
    });
    expect(result.current.error).toBe('Field ID "dup" is used more than once in this form');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('asks for a sign-in when there is no session', async () => {
    getSessionMock.mockResolvedValue(signedOut);
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('Named'));
    let ok = true;
    await act(async () => {
      ok = await result.current.saveForm();
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe('You must be signed in to save forms');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('creates a new form with POST, strips builder-only ids, and redirects to its edit page', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({ slug: 'named-form' }) });
    const { result } = renderHook(() => useFormBuilder());
    act(() => {
      result.current.setName('Named');
      result.current.setDescription('Desc');
      result.current.setSteps([
        { id: 's1', title: 'A', description: '', fields: [{ id: 'f1', idAuto: true, label: 'L' }] } as never,
      ]);
    });

    let ok = false;
    await act(async () => {
      ok = await result.current.saveForm();
    });

    expect(ok).toBe(true);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/forms/create');
    expect(init.method).toBe('POST');
    expect(init.headers.Authorization).toBe('Bearer tok-1');
    const body = JSON.parse(init.body);
    expect(body).toMatchObject({ name: 'Named', description: 'Desc', version: 1 });
    expect(body.steps[0].fields[0]).toEqual({ id: 'f1', label: 'L' });
    expect(window.location.href).toMatch(/\/dev\/forms\/named-form\/edit$/);
    expect(result.current.success).toBe(true);
    expect(result.current.saving).toBe(false);

    act(() => {
      vi.advanceTimersByTime(3000);
    });
    expect(result.current.success).toBe(false);
  });

  it('updates an existing form with PUT and stays on the page', async () => {
    authFetchMock.mockResolvedValue({ ok: true, json: async () => ({ name: 'Old', steps: [{ id: 's1', title: 'T', description: '', fields: [] }] }) });
    fetchMock.mockResolvedValue({ ok: true, json: async () => ({}) });
    const before = window.location.href;
    const { result } = renderHook(() => useFormBuilder('form-7'));
    await waitFor(() => expect(result.current.name).toBe('Old'));

    let ok = false;
    await act(async () => {
      ok = await result.current.saveForm();
    });
    expect(ok).toBe(true);
    expect(fetchMock.mock.calls[0][0]).toBe('/api/forms/form-7/update');
    expect(fetchMock.mock.calls[0][1].method).toBe('PUT');
    expect(window.location.href).toBe(before);
  });

  it('reports a failed save from the server', async () => {
    fetchMock.mockResolvedValue({ ok: false, json: async () => ({}) });
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('Named'));
    let ok = true;
    await act(async () => {
      ok = await result.current.saveForm();
    });
    expect(ok).toBe(false);
    expect(result.current.error).toBe('Failed to save form');
    expect(result.current.saving).toBe(false);
  });

  it('reports a generic save failure when a non-Error is thrown', async () => {
    fetchMock.mockRejectedValue('network');
    const { result } = renderHook(() => useFormBuilder());
    act(() => result.current.setName('Named'));
    await act(async () => {
      await result.current.saveForm();
    });
    expect(result.current.error).toBe('Failed to save form');
  });
});
