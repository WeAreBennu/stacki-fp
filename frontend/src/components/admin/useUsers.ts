// Fetches and refreshes the admin user list

import { useState, useEffect, useCallback } from 'react';
import type { User } from '@/lib/users/types';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';
import { authFetch } from '@/lib/db/authFetch';

export function useUsers() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await authFetch('/api/users');
      if (!response.ok) {
        throw new Error('Could not load users. Check your connection and try again.');
      }
      const data = await response.json();
      setUsers(data);
    } catch (err) {
      setError(getErrorMessage(err, 'Could not load users. Check your connection and try again.'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  return { users, loading, error, refetch: fetchUsers };
}
