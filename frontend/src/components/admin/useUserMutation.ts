// Create/delete/deactivate mutations for admin user management

import { useState } from 'react';
import type { CreateUserInput, User } from '@/lib/users/types';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';
import { authFetch } from '@/lib/db/authFetch';

export function useUserMutation() {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const createUser = async (input: CreateUserInput): Promise<User> => {
    setLoading(true);
    setError(null);
    try {
      const response = await authFetch('/api/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });

      if (!response.ok) {
        const data = await response.json();
        throw new Error(data.error || 'Failed to create user');
      }

      return await response.json();
    } catch (err) {
      const message = getErrorMessage(err, 'An error occurred');
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  const deleteUser = async (id: string): Promise<void> => {
    setError(null);
    try {
      const response = await authFetch(`/api/users/${id}`, { method: 'DELETE' });
      if (!response.ok) throw new Error('Failed to delete user');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to delete user'));
      throw err;
    }
  };

  const deactivateUser = async (id: string): Promise<void> => {
    setError(null);
    try {
      const response = await authFetch(`/api/users/${id}/deactivate`, { method: 'POST' });
      if (!response.ok) throw new Error('Failed to deactivate user');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to deactivate user'));
      throw err;
    }
  };

  const setUsPerson = async (id: string, verified: boolean): Promise<void> => {
    setError(null);
    try {
      const response = await authFetch(`/api/users/${id}/us-person`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ verified }),
      });
      if (!response.ok) throw new Error('Failed to update US person status');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update US person status'));
      throw err;
    }
  };

  return { loading, error, createUser, deleteUser, deactivateUser, setUsPerson };
}
