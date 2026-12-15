// Client-side "Request an edit" flow for a customer's own submission
// (issue #88).

import { useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';

export function useRequestEdit(reference: string, initialMessage = '') {
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState(initialMessage);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const submit = async () => {
    if (!message.trim()) {
      setError('Describe what should change');
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const response = await authFetch(`/api/submissions/mine/${reference}/edit-requests`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message }),
      });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new Error(body?.error ?? 'Failed to send the edit request');
      }
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send the edit request');
    } finally {
      setSubmitting(false);
    }
  };

  const reset = () => {
    setOpen(false);
    setMessage(initialMessage);
    setError(null);
    setSubmitted(false);
  };

  return { open, setOpen, message, setMessage, submitting, error, submitted, submit, reset };
}
