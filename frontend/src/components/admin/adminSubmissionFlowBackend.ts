// FlowBackend adapter for staff editing an existing submitted build sheet.
// Reads the submission's pinned module revisions and answers, and saves via
// PATCH /api/submissions/[id] with optimistic concurrency and an edit reason.
import { authFetch } from '@/lib/db/authFetch';
import { apiFlowBackend } from '@/components/flows/apiFlowBackend';
import type { FlowBackend, FlowLoad, FlowLoadState } from '@/components/flows/flowBackend';
import { requestSubmissionUpdate } from '@/components/admin/requestSubmissionUpdate';
import type { SubmissionWithUser } from '@/lib/submissions/types';

export interface AdminFlowBackendOptions {
  submissionId: string;
  getEditReason(): string;
  getVersion(): number;
  onSaved(updated: SubmissionWithUser): void;
  onConflict(latest: SubmissionWithUser): void;
}

const LOAD_FAILED = 'Failed to load this submitted build sheet';

export function createAdminSubmissionFlowBackend({
  submissionId,
  getEditReason,
  getVersion,
  onSaved,
  onConflict,
}: AdminFlowBackendOptions): FlowBackend {
  return {
    async load(): Promise<FlowLoadState> {
      try {
        const response = await authFetch(`/api/submissions/${submissionId}/flow`);
        const body = (await response.json().catch(() => null)) as FlowLoad | { error?: string } | null;
        if (response.ok && body) {
          return { state: 'ready', data: body as FlowLoad };
        }
        return { state: 'error', message: (body as { error?: string } | null)?.error || LOAD_FAILED };
      } catch {
        return { state: 'error', message: LOAD_FAILED };
      }
    },

    // Drafts are disabled while editing a submitted build sheet.
    saveDraft: apiFlowBackend.saveDraft,

    async submit(_formId, { data }) {
      const result = await requestSubmissionUpdate(submissionId, {
        form_data: data,
        edit_reason: getEditReason().trim(),
        expected_version: getVersion(),
      });
      if (result.kind === 'saved') {
        onSaved(result.submission);
        return { ok: true };
      }
      if (result.kind === 'conflict') {
        onConflict(result.current);
      }
      return { ok: false, error: result.message };
    },

    uploadFiles: apiFlowBackend.uploadFiles,
  };
}
