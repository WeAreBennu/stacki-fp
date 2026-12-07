// Create/edit/delete/deactivate/reactivate mutations for admin user management

import { useState } from 'react';
import type { CreateUserInput, UpdateUserInput, User, UserRole } from '@/lib/users/types';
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
      const message = getErrorMessage(err, 'Could not save the change. Check your connection and try again.');
      setError(message);
      throw err;
    } finally {
      setLoading(false);
    }
  };

  // Uses the server's message when it sends one: the field rule that failed
  // first (e.g. "Another account already uses that email"), then its summary
  // (e.g. "You can't delete your own account"), otherwise the fallback.
  const request = async (url: string, method: string, fallback: string, body?: unknown): Promise<void> => {
    setError(null);
    try {
      const init: RequestInit =
        body === undefined ? { method } : { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) };
      const response = await authFetch(url, init);
      if (!response.ok) {
        // A body that is missing or not JSON falls back to the generic message.
        const data = await Promise.resolve().then(() => response.json()).catch(() => ({}));
        throw new Error(data.details?.[0]?.message || data.error || fallback);
      }
    } catch (err) {
      setError(getErrorMessage(err, fallback));
      throw err;
    }
  };

  const deleteUser = (id: string) => request(`/api/users/${id}`, 'DELETE', 'Failed to delete user');

  const deactivateUser = (id: string) => request(`/api/users/${id}/deactivate`, 'POST', 'Failed to deactivate user');

  // The profile row is the only source of the role: the next request sees it.
  const changeRole = (id: string, role: UserRole) =>
    request(`/api/users/${id}`, 'PATCH', 'Failed to change role', { role });

  // Admin-only: a new temporary password; the user must choose their own next.
  const resetPassword = (id: string, password: string) =>
    request(`/api/users/${id}/password`, 'POST', 'Failed to reset password', { password });

  // Admin-only: names, job title, company, sign-in email (only changed fields).
  const editUser = (id: string, changes: UpdateUserInput) =>
    request(`/api/users/${id}`, 'PATCH', 'Failed to save changes', changes);

  const reactivateUser = (id: string) =>
    request(`/api/users/${id}`, 'PATCH', 'Failed to reactivate user', { is_active: true });

  // Forget the last failure, e.g. before a dialog opens, so it is not shown there.
  const clearError = () => setError(null);

  return { loading, error, clearError, createUser, editUser, deleteUser, deactivateUser, reactivateUser, changeRole, resetPassword };
}
