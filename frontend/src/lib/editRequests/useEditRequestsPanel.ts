// Fetch and resolve state for the admin edit-requests panel (issue #88).

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import type { EditRequest } from './types';

export function useEditRequestsPanel(submissionId: string) {
  const [expanded, setExpanded] = useState(false);
  const [requests, setRequests] = useState<EditRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);

  const load = async () => {
    try {
      const response = await authFetch(`/api/submissions/${submissionId}/edit-requests`);
      if (!response.ok) throw new Error('Failed to load edit requests');
      setRequests(await response.json());
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load edit requests');
    }
  };

  useEffect(() => {
    if (!expanded || requests !== null) return;
    load();
  }, [expanded, submissionId]);

  const resolve = async (requestId: string, status: 'approved' | 'declined', resolutionNote?: string) => {
    setResolvingId(requestId);
    try {
      const response = await authFetch(`/api/submissions/${submissionId}/edit-requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolution_note: resolutionNote }),
      });
      if (!response.ok) throw new Error('Failed to resolve the edit request');
      await load();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve the edit request');
    } finally {
      setResolvingId(null);
    }
  };

  return { expanded, setExpanded, requests, error, resolvingId, resolve };
}
