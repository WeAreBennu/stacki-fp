// Shown when a save was rejected with 409: someone else saved a newer version.
// Offers the three ways out: reload the latest, overwrite it, or keep editing.

import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { SubmissionWithUser } from '@/lib/submissions/types';

interface SubmissionConflictPanelProps {
  latest: SubmissionWithUser;
  saving: boolean;
  onReload: () => void;
  onOverwrite: () => void;
  onKeepEditing: () => void;
}

export function SubmissionConflictPanel({
  latest,
  saving,
  onReload,
  onOverwrite,
  onKeepEditing,
}: SubmissionConflictPanelProps) {
  return (
    <div className="flex gap-3 rounded-md border border-border bg-card px-4 py-3 text-sm">
      <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0 flex-1 space-y-3">
      <div>
        <p className="mb-1 font-semibold">Latest version (v{latest.version})</p>
        <p>Status: {latest.status}</p>
        {latest.review_notes && <p>Notes: {latest.review_notes}</p>}
      </div>
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" size="sm" onClick={onReload} disabled={saving}>
          Reload latest version
        </Button>
        <Button size="sm" onClick={onOverwrite} disabled={saving}>
          Overwrite with my changes
        </Button>
        <Button variant="ghost" size="sm" onClick={onKeepEditing} disabled={saving}>
          Keep editing
        </Button>
      </div>
      </div>
    </div>
  );
}
