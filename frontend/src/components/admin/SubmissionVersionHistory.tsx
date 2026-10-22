// Version history viewer for a submission - #45 (QP team editing capability).
// Fetches lazily (only once expanded) since most submissions have no edits.

import { useEffect, useState } from 'react';
import type { SubmissionVersion } from '@/lib/submissions/types';
import { authFetch } from '@/lib/db/authFetch';
import { isoDateTime } from '@/lib/format/isoDate';

interface SubmissionVersionHistoryProps {
  submissionId: string;
}

export function SubmissionVersionHistory({ submissionId }: SubmissionVersionHistoryProps) {
  const [expanded, setExpanded] = useState(false);
  const [versions, setVersions] = useState<SubmissionVersion[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!expanded || versions !== null) return;

    (async () => {
      try {
        const response = await authFetch(`/api/submissions/${submissionId}/versions`);
        if (!response.ok) throw new Error('Failed to load version history');
        setVersions(await response.json());
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load version history');
      }
    })();
  }, [expanded, submissionId, versions]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="text-sm font-medium text-primary hover:underline"
      >
        {expanded ? 'Hide' : 'Show'} version history
      </button>

      {expanded && (
        <div className="mt-2 space-y-2">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {versions === null && !error && <p className="text-sm text-muted-foreground">Loading...</p>}
          {versions?.length === 0 && (
            <p className="text-sm text-muted-foreground">No edits to form data yet.</p>
          )}
          {versions?.map((version) => (
            <div key={version.id} className="border border-border rounded-sm p-3 text-sm space-y-1">
              <p className="font-mono text-xs text-muted-foreground">{isoDateTime(version.created_at)}</p>
              <p className="font-medium">{version.edit_reason}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
