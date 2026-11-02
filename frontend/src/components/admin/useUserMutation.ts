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
        // Validation failures name the field rule that failed ("Password must be at least 12 characters").
        throw new Error(data.details?.[0]?.message || data.error || 'Failed to create user');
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

  // Uses the server's message when it sends one (e.g. "You can't delete
  // your own account"), otherwise the fallback.
  const request = async (url: string, method: string, fallback: string): Promise<void> => {
    setError(null);
    try {
      const response = await authFetch(url, { method });
      if (!response.ok) {
        // A body that is missing or not JSON falls back to the generic message.
        const data = await Promise.resolve().then(() => response.json()).catch(() => ({}));
        throw new Error(data.error || fallback);
      }
    } catch (err) {
      setError(getErrorMessage(err, fallback));
      throw err;
    }
  };

  const deleteUser = (id: string) => request(`/api/users/${id}`, 'DELETE', 'Failed to delete user');

  const deactivateUser = (id: string) => request(`/api/users/${id}/deactivate`, 'POST', 'Failed to deactivate user');

  return { loading, error, createUser, deleteUser, deactivateUser };
}
