// Manages which client users have been granted access to a form:
// fetches current grants, and grants/revokes access, from the developer
// form builder's "Assign Access" dialog.

import { useState, useEffect, useCallback } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';

export interface FormPermission {
  id: string;
  form_id: string;
  user_id: string;
  granted_by: string | null;
  created_at: string;
}

export function useFormPermissions(formId: string) {
  const [permissions, setPermissions] = useState<FormPermission[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchPermissions = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const response = await authFetch(`/api/forms/${formId}/permissions`);
      if (!response.ok) throw new Error('Failed to fetch permissions');
      const data = await response.json();
      setPermissions(data.permissions);
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to fetch permissions'));
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    fetchPermissions();
  }, [fetchPermissions]);

  const grant = async (userId: string) => {
    const response = await authFetch(`/api/forms/${formId}/permissions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId }),
    });
    if (!response.ok) throw new Error('Failed to grant access');
    await fetchPermissions();
  };

  const revoke = async (userId: string) => {
    const response = await authFetch(`/api/forms/${formId}/permissions`, {
      method: 'DELETE',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ user_id: userId }),
    });
    if (!response.ok) throw new Error('Failed to revoke access');
    await fetchPermissions();
  };

  return { permissions, loading, error, grant, revoke };
}
