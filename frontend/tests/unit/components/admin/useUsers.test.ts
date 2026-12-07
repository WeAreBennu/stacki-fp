import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useUsers } from '@/components/admin/useUsers';
import type { User } from '@/lib/users/types';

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

const mockUsers: User[] = [
  {
    id: '1',
    email: 'dev@qp.local',
    role: 'developer',
    company_id: 'co-qp', company: { id: 'co-qp', name: 'QP', slug: 'qp', is_active: true }, first_name: null, last_name: null, job_title: null,
    is_active: true,
    must_change_password: false,
    created_at: '2026-09-15T10:00:00Z',
    updated_at: '2026-09-15T10:00:00Z',
  },
];

describe('useUsers', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it('starts loading and then populates users on success', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => mockUsers });

    const { result } = renderHook(() => useUsers());

    expect(result.current.loading).toBe(true);

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.users).toEqual(mockUsers);
    expect(result.current.error).toBeNull();

    const [url, options] = (global.fetch as any).mock.calls[0];
    expect(url).toBe('/api/users');
    expect(new Headers(options.headers).get('Authorization')).toBe('Bearer test-token');
  });

  it('sets an error message when the response is not ok', async () => {
    (global.fetch as any).mockResolvedValue({ ok: false, json: async () => ({ error: 'nope' }) });

    const { result } = renderHook(() => useUsers());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe('Could not load users. Check your connection and try again.');
  });

  it('sets a fallback error message when fetch rejects with a non-Error', async () => {
    (global.fetch as any).mockRejectedValue('offline');

    const { result } = renderHook(() => useUsers());

    await waitFor(() => expect(result.current.loading).toBe(false));

    expect(result.current.error).toBe('Could not load users. Check your connection and try again.');
  });

  it('refetches users when refetch is called', async () => {
    (global.fetch as any).mockResolvedValue({ ok: true, json: async () => mockUsers });

    const { result } = renderHook(() => useUsers());
    await waitFor(() => expect(result.current.loading).toBe(false));

    const callsBefore = (global.fetch as any).mock.calls.length;
    await result.current.refetch();

    expect((global.fetch as any).mock.calls.length).toBeGreaterThan(callsBefore);
  });
});
