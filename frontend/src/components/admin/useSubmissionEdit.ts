// Form state and save flow for the submission edit dialog (#10): sends the
// edit against the version the form was loaded from, and on a 409 lets the
// user reload the latest version, overwrite it, or keep editing. form_data
// edits (#251) go through the same reason-required, versioned path.

import { useState } from 'react';
import { requestSubmissionUpdate } from '@/components/admin/requestSubmissionUpdate';
import type { FormDataErrors } from '@/lib/submissions/formDataErrors';
import type { SubmissionWithUser, SubmissionStatus } from '@/lib/submissions/types';

export function useSubmissionEdit(
  submission: SubmissionWithUser,
  onUpdated: (updated: SubmissionWithUser) => void,
  onConflict?: (latest: SubmissionWithUser) => void
) {
  const [status, setStatus] = useState<SubmissionStatus>(submission.status);
  const [reviewNotes, setReviewNotes] = useState(submission.review_notes || '');
  const [editReason, setEditReason] = useState('');
  const [formData, setFormData] = useState(submission.form_data || {});
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Refused answers, shown next to their fields.
  const [fieldErrors, setFieldErrors] = useState<FormDataErrors>({});
  // Shown next to the reason field rather than in the dialog-wide alert.
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [conflict, setConflict] = useState<SubmissionWithUser | null>(null);
  // The version the form was loaded from. Moves forward when the user reloads.
  const [base, setBase] = useState<SubmissionWithUser>(submission);

  const statusChanged = status !== base.status;
  const reviewNotesChanged = reviewNotes !== (base.review_notes || '');
  const formDataChanged = JSON.stringify(formData) !== JSON.stringify(base.form_data || {});

  // key is "stepId.fieldId", matching how SubmissionFormData flattens form_data.
  // value is whatever that field's input emits: a scalar, a group's rows, a
  // toggle-state record, or a unit {value, unit} pair (#251). A flow (build
  // sheet) submission's form_data is itself a FlowAnswers envelope, not a
  // flat stepId map, so its editor replaces the whole object via setFormData
  // instead (SubmissionFlowFormDataEditor).
  const updateFormField = (key: string, value: unknown) => {
    const [stepId, ...rest] = key.split('.');
    const fieldId = rest.join('.');
    setFormData((current) => ({
      ...current,
      [stepId]: { ...(current[stepId] as Record<string, unknown>), [fieldId]: value },
    }));
  };

  // A conflict stays on screen until the user picks a way out, even if a
  // retry fails for another reason.
  const submit = async (payload: Record<string, unknown>) => {
    setSaving(true);
    setError(null);
    setFieldErrors({});

    const result = await requestSubmissionUpdate(submission.id, payload);
    setSaving(false);

    if (result.kind === 'saved') {
      onUpdated(result.submission);
      return;
    }
    setError(result.message);
    if (result.kind === 'error') setFieldErrors(result.fieldErrors);
    if (result.kind === 'conflict') {
      setConflict(result.current);
      onConflict?.(result.current);
    }
  };

  // Picking a submission up for review needs no reason; every other edit does
  // (same rule as updateSubmissionSchema).
  const startingReview = statusChanged && status === 'under_review' && !reviewNotesChanged && !formDataChanged;
  const needsReason = !editReason.trim() && !startingReview;

  const handleSave = () => {
    if (needsReason) {
      setReasonError('Edit reason is required');
      return;
    }
    setReasonError(null);
    return submit({
      ...(statusChanged ? { status } : {}),
      ...(reviewNotesChanged ? { review_notes: reviewNotes } : {}),
      ...(formDataChanged ? { form_data: formData } : {}),
      ...(editReason.trim() ? { edit_reason: editReason } : {}),
      expected_version: base.version,
    });
  };

  // Re-applies everything the user has on screen on top of the latest version.
  const handleOverwrite = () => {
    if (!conflict) return;
    return submit({
      status,
      review_notes: reviewNotes,
      ...(formDataChanged ? { form_data: formData } : {}),
      edit_reason: editReason,
      expected_version: conflict.version,
    });
  };

  const handleReload = () => {
    if (!conflict) return;
    setBase(conflict);
    setStatus(conflict.status);
    setReviewNotes(conflict.review_notes || '');
    setFormData(conflict.form_data || {});
    setConflict(null);
    setError(null);
    setFieldErrors({});
  };

  const handleKeepEditing = () => {
    setConflict(null);
    setError(null);
  };

  return {
    status,
    setStatus,
    reviewNotes,
    setReviewNotes,
    editReason,
    setEditReason,
    formData,
    updateFormField,
    setFormData,
    saving,
    error,
    fieldErrors,
    reasonError,
    needsReason,
    conflict,
    base,
    handleSave,
    handleOverwrite,
    handleReload,
    handleKeepEditing,
  };
}
