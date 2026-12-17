// Fetch and resolve state for the admin edit-requests panel (issue #88).

import { useCallback, useEffect, useRef, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import type { EditRequest } from './types';

async function errorMessage(response: Response, fallback: string): Promise<string> {
  const body = (await response.json().catch(() => null)) as { error?: string } | null;
  return body?.error || fallback;
}

export function useEditRequestsPanel(
  submissionId: string,
  options?: { defaultExpanded?: boolean; onResolved?: () => void }
) {
  const defaultExpanded = Boolean(options?.defaultExpanded);
  const onResolved = options?.onResolved;
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [requests, setRequests] = useState<EditRequest[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const loadedForRef = useRef<string | null>(null);

  const load = useCallback(async () => {
    try {
      const response = await authFetch(`/api/submissions/${submissionId}/edit-requests`);
      if (!response.ok) throw new Error(await errorMessage(response, 'Failed to load edit requests'));
      const data = await response.json();
      setRequests(data);
      loadedForRef.current = submissionId;
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load edit requests');
    }
  }, [submissionId]);

  useEffect(() => {
    setRequests(null);
    setError(null);
    setExpanded(defaultExpanded);
    loadedForRef.current = null;
  }, [submissionId, defaultExpanded]);

  useEffect(() => {
    if (!expanded || loadedForRef.current === submissionId) return;
    void load();
  }, [expanded, submissionId, load]);

  const resolve = async (requestId: string, status: 'approved' | 'declined', resolutionNote?: string) => {
    setResolvingId(requestId);
    try {
      const response = await authFetch(`/api/submissions/${submissionId}/edit-requests/${requestId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status, resolution_note: resolutionNote }),
      });
      if (!response.ok) throw new Error(await errorMessage(response, 'Failed to resolve the edit request'));
      await load();
      onResolved?.();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to resolve the edit request');
    } finally {
      setResolvingId(null);
    }
  };

  return { expanded, setExpanded, requests, error, resolvingId, resolve };
}
