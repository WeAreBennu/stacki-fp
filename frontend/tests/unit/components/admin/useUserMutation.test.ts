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
  role: 'client',
  company_id: 'co-acme',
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

    it('names the first failed rule when validation fails', async () => {
      (global.fetch as any).mockResolvedValue({
        ok: false,
        json: async () => ({
          error: 'Validation failed',
          details: [{ message: 'Password must be at least 12 characters' }, { message: 'other' }],
        }),
      });

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.createUser(input)).rejects.toThrow('Password must be at least 12 characters');
      });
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

    it('says what failed and what to do when the rejection has no message', async () => {
      (global.fetch as any).mockRejectedValue('offline');

      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.createUser(input)).rejects.toBe('offline');
      });

      expect(result.current.error).toBe('Could not save the change. Check your connection and try again.');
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

  describe('changeRole', () => {
    it('PATCHes the new role as JSON', async () => {
      (global.fetch as any).mockResolvedValue({ ok: true });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await result.current.changeRole('7', 'admin');
      });

      const [url, options] = (global.fetch as any).mock.calls[0];
      expect(url).toBe('/api/users/7');
      expect(options.method).toBe('PATCH');
      expect(JSON.parse(options.body)).toEqual({ role: 'admin' });
      expect(new Headers(options.headers).get('Content-Type')).toBe('application/json');
    });

    it('sets an error and rethrows on failure', async () => {
      (global.fetch as any).mockResolvedValue({ ok: false });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.changeRole('7', 'admin')).rejects.toThrow('Failed to change role');
      });

      expect(result.current.error).toBe('Failed to change role');
    });
  });

  describe('editUser', () => {
    it('PATCHes only the given changes', async () => {
      (global.fetch as any).mockResolvedValue({ ok: true });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await result.current.editUser('7', { first_name: 'Ada', email: 'ada@example.com' });
      });

      const [url, options] = (global.fetch as any).mock.calls[0];
      expect(url).toBe('/api/users/7');
      expect(options.method).toBe('PATCH');
      expect(JSON.parse(options.body)).toEqual({ first_name: 'Ada', email: 'ada@example.com' });
    });

    it('uses the rule the server names over its summary, e.g. a taken email', async () => {
      const message = 'Another account already uses that email';
      (global.fetch as any).mockResolvedValue({ ok: false, json: async () => ({ error: 'x', details: [{ message }] }) });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.editUser('7', { email: 'a@b.com' })).rejects.toThrow(message);
      });
      expect(result.current.error).toBe(message);
    });
  });

  describe('reactivateUser', () => {
    it('PATCHes is_active true', async () => {
      (global.fetch as any).mockResolvedValue({ ok: true });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await result.current.reactivateUser('7');
      });

      const [url, options] = (global.fetch as any).mock.calls[0];
      expect(url).toBe('/api/users/7');
      expect(JSON.parse(options.body)).toEqual({ is_active: true });
    });

    it('falls back to its own message on failure', async () => {
      (global.fetch as any).mockResolvedValue({ ok: false });
      const { result } = renderHook(() => useUserMutation());

      await act(async () => {
        await expect(result.current.reactivateUser('7')).rejects.toThrow('Failed to reactivate user');
      });
    });
  });
});
