// Form data of a submission, field by field. Confidential fields carry a
// badge, and encrypted file uploads get a Download button (the server
// decrypts and logs the download).

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { ConfidentialBadge } from '@/components/confidential/ItarBanner';
import { GroupRowsTable } from './GroupRowsTable';
import { TOGGLES_SUFFIX } from '@/lib/forms/groupToggles';
import { downloadSubmissionFile } from '@/lib/confidential/downloadSubmissionFile';
import type { SubmissionWithUser } from '@/lib/submissions/types';
import type { UploadedFileRef } from '@/lib/forms/types';

const isEncryptedFile = (value: unknown): value is UploadedFileRef =>
  !!value && typeof value === 'object' && (value as UploadedFileRef).encrypted === true;

// A group value is an array of row objects. Uploaded file refs are also
// arrays of objects, but they always carry a stored path, so they are excluded.
const isGroupRows = (value: unknown): value is Array<Record<string, unknown>> =>
  Array.isArray(value) &&
  value.length > 0 &&
  value.every((item) => item !== null && typeof item === 'object' && !Array.isArray(item) && !('path' in item));

function Value({ submissionId, fieldKey, value }: { submissionId: string; fieldKey: string; value: unknown }) {
  const [error, setError] = useState<string | null>(null);
  const files = (Array.isArray(value) ? value : [value]).filter(isEncryptedFile);

  if (files.length > 0) {
    return (
      <div className="space-y-1">
        {files.map((file, index) => (
          <Button
            key={file.path}
            type="button"
            variant="outline"
            size="sm"
            onClick={() =>
              downloadSubmissionFile(submissionId, fieldKey, index, file.name).catch((err: Error) => setError(err.message))
            }
          >
            Download {file.name}
          </Button>
        ))}
        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
      </div>
    );
  }

  if (typeof value === 'object' && value !== null) {
    return (
      <pre className="text-sm bg-white p-2 rounded border whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>
    );
  }
  return <p className="text-sm">{String(value)}</p>;
}

export function SubmissionFormData({ submission }: { submission: SubmissionWithUser }) {
  const confidential = new Set(submission.confidential_fields ?? []);
  // Group row toggles are stored as "<group>__toggles" next to the group.
  const toggleStates = new Map<string, Record<string, unknown>>();
  for (const [stepId, stepData] of Object.entries(submission.form_data || {})) {
    for (const [fieldId, state] of Object.entries(stepData ?? {})) {
      if (fieldId.endsWith(TOGGLES_SUFFIX) && state && typeof state === 'object') {
        toggleStates.set(`${stepId}.${fieldId.slice(0, -TOGGLES_SUFFIX.length)}`, state as Record<string, unknown>);
      }
    }
  }
  const rows = Object.entries(submission.form_data || {}).flatMap(([stepId, stepData]) =>
    stepData && typeof stepData === 'object' && !Array.isArray(stepData)
      ? Object.entries(stepData)
          .filter(([fieldId]) => !fieldId.endsWith(TOGGLES_SUFFIX))
          .map(([fieldId, value]) => ({ key: `${stepId}.${fieldId}`, label: fieldId, value }))
      : [{ key: stepId, label: stepId, value: stepData }]
  );

  return (
    <div className="bg-gray-50 rounded-lg p-4 space-y-3">
      {rows.map(({ key, label, value }) => (
        <div key={key} className="border-b border-gray-200 pb-2 last:border-0">
          <Label className="text-xs uppercase text-gray-600">
            {label.replace(/_/g, ' ')}
            {confidential.has(key) && <ConfidentialBadge />}
          </Label>
          <div className="mt-1">
            {isGroupRows(value) ? (
              <GroupRowsTable
                label={label}
                fieldKey={key}
                rows={value}
                confidential={confidential}
                toggles={toggleStates.get(key)}
                toggleLabels={submission.toggle_labels?.[key]}
              />
            ) : (
              <Value submissionId={submission.id} fieldKey={key} value={value} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
}
