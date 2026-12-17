// Staff editor for a submitted build sheet: opens the exact pinned flow
// version (including unfilled fields) using FlowRunnerReady with drafts off.
import { useMemo, useRef, useState } from 'react';
import { ArrowLeft, CircleAlert, CircleCheck } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FlowBackendContext } from '@/components/flows/flowBackend';
import { FlowRunnerReady } from '@/components/flows/FlowRunnerReady';
import { useFlowLoad } from '@/components/flows/useFlowLoad';
import { DESTRUCTIVE_ALERT } from '@/components/flows/flowStyles';
import { EditRequestsPanel } from '@/components/admin/EditRequestsPanel';
import { AdminSubmissionSaveBar } from '@/components/admin/AdminSubmissionSaveBar';
import { createAdminSubmissionFlowBackend } from '@/components/admin/adminSubmissionFlowBackend';
import { outlineButton, smallButton } from '@/components/admin/adminStyles';
import type { SubmissionWithUser } from '@/lib/submissions/types';
import { cn } from '@/lib/utils';

export interface EditableSubmissionMeta {
  id: string;
  reference: string;
  version: number;
  user_email: string;
  pending_edit_request?: boolean;
}

const noop = () => undefined;

function AdminSubmissionEditBody({
  submission,
  reloadKey,
  version,
  saved,
  conflict,
  editReason,
  reasonError,
  reasonRef,
  onEditReasonChange,
  onSaveAttempt,
  onReloadLatest,
}: {
  submission: EditableSubmissionMeta;
  reloadKey: number;
  version: number;
  saved: boolean;
  conflict: SubmissionWithUser | null;
  editReason: string;
  reasonError: string | null;
  reasonRef: React.RefObject<HTMLTextAreaElement | null>;
  onEditReasonChange(value: string): void;
  onSaveAttempt(submit: () => void): void;
  onReloadLatest(nextVersion: number): void;
}) {
  const result = useFlowLoad();

  if (result.state === 'loading') {
    return <div className="p-8 text-center text-sm text-muted-foreground">Loading build sheet...</div>;
  }
  if (result.state === 'error') {
    return (
      <div className="mx-auto max-w-2xl space-y-4 px-4 py-8 sm:px-8">
        <Alert variant="destructive" className={DESTRUCTIVE_ALERT}>
          <CircleAlert aria-hidden="true" />
          <AlertDescription>{result.message}</AlertDescription>
        </Alert>
        <a href="/admin/submissions" className={outlineButton}>
          <ArrowLeft aria-hidden="true" />
          Back to submissions
        </a>
      </div>
    );
  }

  return (
    <FlowRunnerReady
      key={reloadKey}
      load={result.data}
      disableDrafts
      eyebrowText={`Edit submission · ${submission.reference}`}
      onSubmitted={noop}
      onDraftSaved={noop}
      headerAction={
        <div className="flex flex-wrap items-center gap-3">
          <span className="font-mono text-xs text-muted-foreground">
            {submission.user_email} · Version {version}
          </span>
          <a href="/admin/submissions" className={cn(outlineButton, smallButton)}>
            <ArrowLeft aria-hidden="true" />
            Back to submissions
          </a>
        </div>
      }
      beforeGrid={
        <div className="space-y-4">
          {saved && (
            <Alert variant="success" role="status">
              <CircleCheck aria-hidden="true" />
              <AlertDescription>Changes saved. Now on version {version}.</AlertDescription>
            </Alert>
          )}
          {conflict && (
            <Alert variant="destructive" className={DESTRUCTIVE_ALERT}>
              <CircleAlert aria-hidden="true" />
              <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
                <span>This submission was modified (now version {conflict.version}). Reload before saving again.</span>
                <Button type="button" size="sm" variant="outline" onClick={() => onReloadLatest(conflict.version)}>
                  Reload latest
                </Button>
              </AlertDescription>
            </Alert>
          )}
          <EditRequestsPanel
            submissionId={submission.id}
            defaultExpanded={Boolean(submission.pending_edit_request)}
          />
        </div>
      }
      renderSaveBar={({ submitting, submit }) => (
        <AdminSubmissionSaveBar
          editReason={editReason}
          onEditReasonChange={onEditReasonChange}
          reasonError={reasonError}
          reasonRef={reasonRef}
          submitting={submitting}
          onSave={() => onSaveAttempt(submit)}
        />
      )}
    />
  );
}

export function AdminSubmissionEdit({ submission }: { submission: EditableSubmissionMeta }) {
  const [version, setVersion] = useState(submission.version);
  const [editReason, setEditReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [conflict, setConflict] = useState<SubmissionWithUser | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const versionRef = useRef(version);
  const reasonValueRef = useRef(editReason);
  const reasonRef = useRef<HTMLTextAreaElement>(null);
  versionRef.current = version;
  reasonValueRef.current = editReason;

  const backend = useMemo(
    () =>
      createAdminSubmissionFlowBackend({
        submissionId: submission.id,
        getEditReason: () => reasonValueRef.current,
        getVersion: () => versionRef.current,
        onSaved: (updated) => {
          setVersion(updated.version);
          setEditReason('');
          setReasonError(null);
          setConflict(null);
          setSaved(true);
        },
        onConflict: (latest) => {
          setSaved(false);
          setConflict(latest);
        },
      }),
    [submission.id, reloadKey],
  );

  const handleSaveAttempt = (submit: () => void) => {
    setSaved(false);
    if (!editReason.trim()) {
      setReasonError('Edit reason is required');
      reasonRef.current?.focus();
      return;
    }
    setReasonError(null);
    submit();
  };

  const handleReloadLatest = (nextVersion: number) => {
    setVersion(nextVersion);
    setConflict(null);
    setSaved(false);
    setReloadKey((k) => k + 1);
  };

  return (
    <FlowBackendContext.Provider value={backend}>
      <AdminSubmissionEditBody
        submission={submission}
        reloadKey={reloadKey}
        version={version}
        saved={saved}
        conflict={conflict}
        editReason={editReason}
        reasonError={reasonError}
        reasonRef={reasonRef}
        onEditReasonChange={(value) => {
          setEditReason(value);
          if (reasonError) setReasonError(null);
        }}
        onSaveAttempt={handleSaveAttempt}
        onReloadLatest={handleReloadLatest}
      />
    </FlowBackendContext.Provider>
  );
}
