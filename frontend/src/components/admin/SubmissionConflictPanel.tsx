// Shown when a save was rejected with 409: someone else saved a newer version.
// Offers the three ways out: reload the latest, overwrite it, or keep editing.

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
    <div className="text-sm border border-destructive/40 rounded-sm p-3 bg-destructive/5 space-y-3">
      <div>
        <p className="font-medium mb-1">Latest version (v{latest.version})</p>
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
  );
}
