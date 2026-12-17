// Persistent edit-reason input and save button for staff editing a submitted
// build sheet from any page of the flow.
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';

interface AdminSubmissionSaveBarProps {
  editReason: string;
  onEditReasonChange(value: string): void;
  reasonError: string | null;
  reasonRef: React.Ref<HTMLTextAreaElement>;
  submitting: boolean;
  onSave(): void;
}

export function AdminSubmissionSaveBar({
  editReason,
  onEditReasonChange,
  reasonError,
  reasonRef,
  submitting,
  onSave,
}: AdminSubmissionSaveBarProps) {
  return (
    <section
      aria-label="Save submission changes"
      className="flex flex-col gap-3 rounded-lg border border-border-strong bg-card p-4 sm:flex-row sm:items-end"
    >
      <div className="min-w-0 flex-1 space-y-1">
        <Label htmlFor="admin-form-edit-reason">Reason for this edit</Label>
        <Textarea
          id="admin-form-edit-reason"
          ref={reasonRef}
          value={editReason}
          onChange={(e) => onEditReasonChange(e.target.value)}
          rows={2}
          placeholder="Required - explain what changed and why"
          aria-invalid={reasonError ? true : undefined}
          aria-describedby={reasonError ? 'admin-form-edit-reason-error' : undefined}
        />
        {reasonError && (
          <p id="admin-form-edit-reason-error" className="text-xs font-semibold text-destructive">
            {reasonError}
          </p>
        )}
      </div>
      <Button type="button" onClick={onSave} disabled={submitting}>
        {submitting ? 'Saving...' : 'Save changes'}
      </Button>
    </section>
  );
}
