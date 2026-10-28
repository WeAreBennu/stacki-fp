// Version history viewer for a submission - #45 (QP team editing capability).
// Fetches lazily (only once expanded) since most submissions have no edits.

import { useEffect, useState } from 'react';
import type { SubmissionVersion } from '@/lib/submissions/types';
import { authFetch } from '@/lib/db/authFetch';
import { isoDateTime } from '@/lib/format/isoDate';
import { linkButton, table, td, th, tr } from './adminStyles';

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
    <section aria-label="Version history" className="space-y-2">
      <button
        type="button"
        aria-expanded={expanded}
        onClick={() => setExpanded((v) => !v)}
        className={linkButton}
      >
        {expanded ? 'Hide' : 'Show'} version history
      </button>

      {expanded && (
        <div className="space-y-2">
          {error && <p className="text-sm text-destructive">{error}</p>}
          {versions === null && !error && <p className="text-sm text-muted-foreground">Loading...</p>}
          {versions?.length === 0 && (
            <p className="text-sm text-muted-foreground">No edits to form data yet.</p>
          )}
          {versions && versions.length > 0 && (
            <table className={table}>
              <thead>
                <tr>
                  <th scope="col" className={th}>Saved</th>
                  <th scope="col" className={th}>Reason for edit</th>
                </tr>
              </thead>
              <tbody>
                {versions.map((version) => (
                  <tr key={version.id} className={tr}>
                    <td className={`${td} whitespace-nowrap font-mono text-xs tabular-nums`}>{isoDateTime(version.created_at)}</td>
                    <td className={td}>{version.edit_reason}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </section>
  );
}
