import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor, act } from '@testing-library/react';

const authFetchMock = vi.fn();
vi.mock('@/lib/db/authFetch', () => ({
  authFetch: (...args: unknown[]) => authFetchMock(...args),
}));

import { useFormPermissions } from '@/components/dev/useFormPermissions';

const okJson = (body: unknown) => ({ ok: true, json: async () => body });
const fail = { ok: false, json: async () => ({}) };

describe('useFormPermissions (coverage)', () => {
  beforeEach(() => {
    authFetchMock.mockReset();
  });

  it('loads the grants for the form on mount', async () => {
    const permissions = [{ id: 'p1', form_id: 'f1', user_id: 'u1', granted_by: null, created_at: 'x' }];
    authFetchMock.mockResolvedValueOnce(okJson({ permissions }));

    const { result } = renderHook(() => useFormPermissions('f1'));
    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(authFetchMock).toHaveBeenCalledWith('/api/forms/f1/permissions');
    expect(result.current.permissions).toEqual(permissions);
    expect(result.current.error).toBeNull();
  });

  it('reports a fetch failure as an error message', async () => {
    authFetchMock.mockResolvedValueOnce(fail);

    const { result } = renderHook(() => useFormPermissions('f1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('Failed to fetch permissions');
    expect(result.current.permissions).toEqual([]);
  });

  it('grants access with a POST and refreshes the list', async () => {
    authFetchMock
      .mockResolvedValueOnce(okJson({ permissions: [] }))
      .mockResolvedValueOnce(okJson({}))
      .mockResolvedValueOnce(okJson({ permissions: [{ id: 'p2', form_id: 'f1', user_id: 'u2', granted_by: 'a', created_at: 'y' }] }));

    const { result } = renderHook(() => useFormPermissions('f1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.grant('u2');
    });

    expect(authFetchMock).toHaveBeenNthCalledWith(2, '/api/forms/f1/permissions', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 'u2' }),
    });
    expect(result.current.permissions).toHaveLength(1);
  });

  it('throws when granting access fails', async () => {
    authFetchMock.mockResolvedValueOnce(okJson({ permissions: [] })).mockResolvedValueOnce(fail);

    const { result } = renderHook(() => useFormPermissions('f1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await expect(result.current.grant('u9')).rejects.toThrow('Failed to grant access');
  });

  it('revokes access with a DELETE and refreshes the list', async () => {
    authFetchMock
      .mockResolvedValueOnce(okJson({ permissions: [] }))
      .mockResolvedValueOnce(okJson({}))
      .mockResolvedValueOnce(okJson({ permissions: [] }));

    const { result } = renderHook(() => useFormPermissions('f1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await act(async () => {
      await result.current.revoke('u2');
    });

    expect(authFetchMock).toHaveBeenNthCalledWith(2, '/api/forms/f1/permissions', {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: 'u2' }),
    });
    expect(authFetchMock).toHaveBeenCalledTimes(3);
  });

  it('throws when revoking access fails', async () => {
    authFetchMock.mockResolvedValueOnce(okJson({ permissions: [] })).mockResolvedValueOnce(fail);

    const { result } = renderHook(() => useFormPermissions('f1'));
    await waitFor(() => expect(result.current.loading).toBe(false));

    await expect(result.current.revoke('u9')).rejects.toThrow('Failed to revoke access');
  });

  it('uses the error message from a thrown exception when fetching fails', async () => {
    authFetchMock.mockRejectedValueOnce(new Error('offline'));

    const { result } = renderHook(() => useFormPermissions('f1'));
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.error).toBe('offline');
  });
});
