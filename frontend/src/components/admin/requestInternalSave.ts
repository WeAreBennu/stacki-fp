// Sends one save of a build sheet's internal (QP only) answers (#121) and
// classifies the outcome: saved, a conflict (409, with the current values) or an error.
import { authFetch } from '@/lib/db/authFetch';
import type { InternalData } from '@/lib/flows/internalData';
import type { InternalRecord } from '@/lib/submissions/internalDetail';

export type InternalSaveResult =
  | { kind: 'saved'; internal: InternalRecord }
  | { kind: 'conflict'; current: InternalRecord }
  | { kind: 'error'; message: string };

export interface InternalSavePayload {
  data: InternalData;
  expected_version: number;
  edit_reason: string;
}

const FALLBACK_ERROR = 'Failed to save the internal fields';

export async function requestInternalSave(id: string, payload: InternalSavePayload): Promise<InternalSaveResult> {
  try {
    const response = await authFetch(`/api/submissions/${id}/internal`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const body = await response.json();
    if (response.status === 409) return { kind: 'conflict', current: body.current };
    if (!response.ok) return { kind: 'error', message: body.error || FALLBACK_ERROR };
    return { kind: 'saved', internal: body.internal };
  } catch (error) {
    return { kind: 'error', message: error instanceof Error ? error.message : FALLBACK_ERROR };
  }
}
