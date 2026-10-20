// Edit dialog for a single submission - status + review notes, with the
// optimistic-concurrency-control fields (#10) and the required edit reason
// and version history that #45 (QP team editing) calls for.

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { SubmissionVersionHistory } from '@/components/admin/SubmissionVersionHistory';
import { SubmissionFormData } from '@/components/admin/SubmissionFormData';
import { useSubmissionDetail } from '@/components/admin/useSubmissionDetail';
import { ItarBanner } from '@/components/confidential/ItarBanner';
import { SubmissionConflictPanel } from '@/components/admin/SubmissionConflictPanel';
import { requestSubmissionUpdate } from '@/components/admin/requestSubmissionUpdate';
import type { SubmissionWithUser, SubmissionStatus } from '@/lib/submissions/types';

const STATUS_OPTIONS: SubmissionStatus[] = ['draft', 'submitted', 'under_review', 'approved', 'rejected'];

export function getStatusColor(status: SubmissionStatus) {
  switch (status) {
    case 'draft':
      return 'bg-gray-100 text-gray-800';
    case 'submitted':
      return 'bg-blue-100 text-blue-800';
    case 'under_review':
      return 'bg-yellow-100 text-yellow-800';
    case 'approved':
      return 'bg-green-100 text-green-800';
    case 'rejected':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-gray-100 text-gray-800';
  }
}

interface SubmissionEditDialogProps {
  submission: SubmissionWithUser;
  onClose: () => void;
  onUpdated: (updated: SubmissionWithUser) => void;
}

export function SubmissionEditDialog({ submission, onClose, onUpdated }: SubmissionEditDialogProps) {
  const [status, setStatus] = useState<SubmissionStatus>(submission.status);
  const [reviewNotes, setReviewNotes] = useState(submission.review_notes || '');
  const [editReason, setEditReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<SubmissionWithUser | null>(null);
  // The version the form was loaded from. Moves forward when the user reloads.
  const [base, setBase] = useState<SubmissionWithUser>(submission);
  const { detail, error: detailError } = useSubmissionDetail(submission);

  const statusChanged = status !== base.status;
  const reviewNotesChanged = reviewNotes !== (base.review_notes || '');

  const submit = async (payload: Record<string, unknown>) => {
    setSaving(true);
    setError(null);

    // A conflict stays on screen until the user picks a way out, even if
    // the retry fails for another reason.
    const result = await requestSubmissionUpdate(submission.id, payload);
    setSaving(false);

    if (result.kind === 'saved') {
      onUpdated(result.submission);
      return;
    }
    setError(result.message);
    if (result.kind === 'conflict') setConflict(result.current);
  };

  const handleSave = () => {
    if (!editReason.trim()) {
      setError('Edit reason is required');
      return;
    }
    return submit({
      ...(statusChanged ? { status } : {}),
      ...(reviewNotesChanged ? { review_notes: reviewNotes } : {}),
      edit_reason: editReason,
      expected_version: base.version,
    });
  };

  // Re-applies everything the user has on screen on top of the latest version.
  const handleOverwrite = () => {
    if (!conflict) return;
    return submit({
      status,
      review_notes: reviewNotes,
      edit_reason: editReason,
      expected_version: conflict.version,
    });
  };

  const handleReload = () => {
    if (!conflict) return;
    setBase(conflict);
    setStatus(conflict.status);
    setReviewNotes(conflict.review_notes || '');
    setConflict(null);
    setError(null);
  };

  const handleKeepEditing = () => {
    setConflict(null);
    setError(null);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Submission Details</DialogTitle>
        </DialogHeader>

        <div className="min-w-0 space-y-6">
          {detail?.itar_marking && <ItarBanner marking={detail.itar_marking} />}

          {error && (
            <Alert className="bg-red-50 border-red-200 text-red-900">
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {conflict && (
            <SubmissionConflictPanel
              latest={conflict}
              saving={saving}
              onReload={handleReload}
              onOverwrite={handleOverwrite}
              onKeepEditing={handleKeepEditing}
            />
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label>ID</Label>
              <p className="font-mono text-sm">{submission.id}</p>
            </div>
            <div>
              <Label>User</Label>
              <p>{submission.user_email}</p>
              <p className="text-sm text-gray-500">{submission.user_role}</p>
            </div>
            <div>
              <Label>Created</Label>
              <p>{new Date(submission.created_at).toLocaleString()}</p>
            </div>
            <div>
              <Label>Version</Label>
              <p>{base.version}</p>
            </div>
          </div>

          <div>
            <Label htmlFor="submission-status">Status</Label>
            <select
              id="submission-status"
              value={status}
              onChange={(e) => setStatus(e.target.value as SubmissionStatus)}
              className="mt-1 border rounded px-3 py-2 text-sm w-full"
            >
              {STATUS_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option.replace(/_/g, ' ')}
                </option>
              ))}
            </select>
          </div>

          <div>
            <Label htmlFor="submission-review-notes">Review notes</Label>
            <Textarea
              id="submission-review-notes"
              value={reviewNotes}
              onChange={(e) => setReviewNotes(e.target.value)}
              className="mt-1"
              rows={3}
            />
          </div>

          <div>
            <Label htmlFor="submission-edit-reason">Reason for this edit</Label>
            <Textarea
              id="submission-edit-reason"
              value={editReason}
              onChange={(e) => setEditReason(e.target.value)}
              className="mt-1"
              rows={2}
              placeholder="Required - explain why you're making this change"
            />
          </div>

          <div>
            <Label className="mb-2 block">Form Data</Label>
            {detail ? (
              <SubmissionFormData submission={detail} />
            ) : detailError ? (
              <p role="alert" className="text-sm text-red-700">{detailError}</p>
            ) : (
              <p className="text-sm text-muted-foreground">Loading form data...</p>
            )}
          </div>

          <SubmissionVersionHistory submissionId={submission.id} />
        </div>

        <DialogFooter className="pt-4 border-t">
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
          <Button onClick={handleSave} disabled={saving}>
            {saving ? 'Saving...' : 'Save'}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
