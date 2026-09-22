import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';
import { useFormPermissions } from '@/components/dev/useFormPermissions';

vi.mock('@/lib/db/supabase', () => ({
  supabase: {
    auth: {
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: 'test-token' } },
      }),
    },
  },
}));

global.fetch = vi.fn();

const permission = { id: 'p1', form_id: 'form-1', user_id: 'user-1', granted_by: 'admin-1', created_at: 't' };

describe('useFormPermissions', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('loads the current grants for the form', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => ({ permissions: [permission] }) });

    const { result } = renderHook(() => useFormPermissions('form-1'));

    expect(result.current.loading).toBe(true);
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.permissions).toEqual([permission]);

    const [url] = (global.fetch as any).mock.calls[0];
    expect(url).toBe('/api/forms/form-1/permissions');
  });

  it('grants access and refetches', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ permissions: [] }) })
      .mockResolvedValueOnce({ ok: true, json: async () => permission })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ permissions: [permission] }) });

    const { result } = renderHook(() => useFormPermissions('form-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.grant('user-1');
    });

    const [url, options] = (global.fetch as any).mock.calls[1];
    expect(url).toBe('/api/forms/form-1/permissions');
    expect(options.method).toBe('POST');
    expect(options.body).toBe(JSON.stringify({ user_id: 'user-1' }));
    expect(result.current.permissions).toEqual([permission]);
  });

  it('revokes access and refetches', async () => {
    (global.fetch as any)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ permissions: [permission] }) })
      .mockResolvedValueOnce({ ok: true })
      .mockResolvedValueOnce({ ok: true, json: async () => ({ permissions: [] }) });

    const { result } = renderHook(() => useFormPermissions('form-1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.revoke('user-1');
    });

    const [url, options] = (global.fetch as any).mock.calls[1];
    expect(url).toBe('/api/forms/form-1/permissions');
    expect(options.method).toBe('DELETE');
    expect(options.body).toBe(JSON.stringify({ user_id: 'user-1' }));
    expect(result.current.permissions).toEqual([]);
  });
});
