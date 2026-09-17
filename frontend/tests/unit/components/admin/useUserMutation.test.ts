import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useUserMutation } from '@/components/admin/useUserMutation';
import type { CreateUserInput } from '@/lib/users/types';

global.fetch = vi.fn();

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

      expect(global.fetch).toHaveBeenCalledWith('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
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

      expect(global.fetch).toHaveBeenCalledWith('/api/users/1', { method: 'DELETE' });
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

      expect(global.fetch).toHaveBeenCalledWith('/api/users/1/deactivate', { method: 'POST' });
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
});
