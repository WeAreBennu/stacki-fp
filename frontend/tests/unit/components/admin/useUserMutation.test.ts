import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useUserMutation } from '@/components/admin/useUserMutation';
import type { CreateUserInput } from '@/lib/users/types';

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

function authHeaderOf(callIndex = 0): string | null {
  const [, options] = (global.fetch as any).mock.calls[callIndex];
  return new Headers(options.headers).get('Authorization');
}

const input: CreateUserInput = {
  email: 'new@example.com',
  password: 'Password123!',
  role: 'client',
  company_name: 'Acme',
};

describe('useUserMutation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createUser', () => {
    it('posts the input and returns the created user on success', async () => {
      const created = { id: '3', email: input.email };
      (global.fetch as any).mockResolvedValue({ ok: true, json: async () => created });

      const { result } = renderHook(() => useUserMutation());

      let response: any;
      await act(async () => {
        response = await result.current.createUser(input);
      });

      const [url, options] = (global.fetch as any).mock.calls[0];
      expect(url).toBe('/api/users');
      expect(options.method).toBe('POST');
      expect(options.body).toBe(JSON.stringify(input));
      expect(new Headers(options.headers).get('Content-Type')).toBe('application/json');
      expect(authHeaderOf()).toBe('Bearer test-token');
      expect(response).toEqual(created);
      expect(result.current.loading).toBe(false);
      expect(result.current.error).toBeNull();
    });

    it('sets the API error message and rethrows on failure', async () => {
      (global.fetch as any).mockResolvedValue({ ok: false, json: async () => ({ error: 'Email already exists' }) });

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.createUser(input)).rejects.toThrow('Email already exists');
      });

      expect(result.current.error).toBe('Email already exists');
    });

    it('falls back to a generic message when the API gives no error field', async () => {
      (global.fetch as any).mockResolvedValue({ ok: false, json: async () => ({}) });

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.createUser(input)).rejects.toThrow('Failed to create user');
      });
    });

    it('handles a rejected fetch promise', async () => {
      (global.fetch as any).mockRejectedValue(new Error('Network error'));

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.createUser(input)).rejects.toThrow('Network error');
      });

      expect(result.current.error).toBe('Network error');
    });
  });

  describe('deleteUser', () => {
    it('sends a DELETE request', async () => {
      (global.fetch as any).mockResolvedValue({ ok: true });

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await result.current.deleteUser('1');
      });

      const [url, options] = (global.fetch as any).mock.calls[0];
      expect(url).toBe('/api/users/1');
      expect(options.method).toBe('DELETE');
      expect(authHeaderOf()).toBe('Bearer test-token');
      expect(result.current.error).toBeNull();
    });

    it('sets an error and rethrows on failure', async () => {
      (global.fetch as any).mockResolvedValue({ ok: false });

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.deleteUser('1')).rejects.toThrow('Failed to delete user');
      });

      expect(result.current.error).toBe('Failed to delete user');
    });
  });

  describe('deactivateUser', () => {
    it('sends a POST request to the deactivate endpoint', async () => {
      (global.fetch as any).mockResolvedValue({ ok: true });

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await result.current.deactivateUser('1');
      });

      const [url, options] = (global.fetch as any).mock.calls[0];
      expect(url).toBe('/api/users/1/deactivate');
      expect(options.method).toBe('POST');
      expect(authHeaderOf()).toBe('Bearer test-token');
    });

    it('sets an error and rethrows on failure', async () => {
      (global.fetch as any).mockResolvedValue({ ok: false });

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.deactivateUser('1')).rejects.toThrow('Failed to deactivate user');
      });

      expect(result.current.error).toBe('Failed to deactivate user');
    });
  });

  describe('setUsPerson', () => {
    it('posts the new status to the US person endpoint', async () => {
      (global.fetch as any).mockResolvedValue({ ok: true });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await result.current.setUsPerson('3', true);
      });

      const [url, options] = (global.fetch as any).mock.calls[0];
      expect(url).toBe('/api/users/3/us-person');
      expect(options.method).toBe('POST');
      expect(JSON.parse(options.body)).toEqual({ verified: true });
    });

    it('sets an error and rethrows on failure', async () => {
      (global.fetch as any).mockResolvedValue({ ok: false });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.setUsPerson('3', false)).rejects.toThrow('Failed to update US person status');
      });

      expect(result.current.error).toBe('Failed to update US person status');
    });
  });
});
