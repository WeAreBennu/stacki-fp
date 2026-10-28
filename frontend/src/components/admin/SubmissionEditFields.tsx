// The editable fields of the submission edit dialog: status, review notes
// and the required reason for the edit.

import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { fieldClass } from '@/components/ui/traveler';
import { STATUS_LABELS } from '@/lib/submissions/statusLabels';
import type { SubmissionStatus } from '@/lib/submissions/types';
import { cn } from '@/lib/utils';

export const STATUS_OPTIONS: SubmissionStatus[] = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];

interface SubmissionEditFieldsProps {
  status: SubmissionStatus;
  onStatusChange: (status: SubmissionStatus) => void;
  reviewNotes: string;
  onReviewNotesChange: (notes: string) => void;
  editReason: string;
  onEditReasonChange: (reason: string) => void;
}

export function SubmissionEditFields({
  status,
  onStatusChange,
  reviewNotes,
  onReviewNotesChange,
  editReason,
  onEditReasonChange,
}: SubmissionEditFieldsProps) {
  return (
    <div className="space-y-6">
      <div>
        <Label htmlFor="submission-status">Status</Label>
        <select
          id="submission-status"
          value={status}
          onChange={(e) => onStatusChange(e.target.value as SubmissionStatus)}
          className={cn(fieldClass, 'mt-1 w-full')}
        >
          {STATUS_OPTIONS.map((option) => (
            <option key={option} value={option}>
              {STATUS_LABELS[option]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <Label htmlFor="submission-review-notes">Review notes</Label>
        <Textarea
          id="submission-review-notes"
          value={reviewNotes}
          onChange={(e) => onReviewNotesChange(e.target.value)}
          className="mt-1"
          rows={3}
        />
      </div>

      <div>
        <Label htmlFor="submission-edit-reason">Reason for this edit</Label>
        <Textarea
          id="submission-edit-reason"
          value={editReason}
          onChange={(e) => onEditReasonChange(e.target.value)}
          className="mt-1"
          rows={2}
          placeholder="Required - explain why you're making this change"
        />
      </div>
    </div>
  );
}
