// Uploads selected files immediately on selection (Supabase Storage in the
// portal; see FlowBackend.uploadFiles), so
// only serializable {path, name, size} metadata ever lands in form_data -
// a raw browser File has no enumerable properties and JSON.stringify was
// silently turning every upload into `{}` on both autosave and submit.

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { useFlowBackend } from '@/components/flows/flowBackend';
import type { FormField, UploadedFileRef } from '@/lib/forms/types';
import { FieldError } from './FieldError';

interface FileUploadFieldProps {
  field: FormField;
  value: UploadedFileRef | UploadedFileRef[] | null | undefined;
  onChange: (value: UploadedFileRef | UploadedFileRef[] | null) => void;
  formId?: string;
  // The field has an error of its own (missing answer or a failed rule).
  invalid?: boolean;
  disabled?: boolean;
  disabledReason?: string;
}

export function FileUploadField({
  field,
  value,
  onChange,
  formId,
  invalid,
  disabled,
  disabledReason,
}: FileUploadFieldProps) {
  const backend = useFlowBackend();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const uploaded = Array.isArray(value) ? value : value ? [value] : [];
  const reasonId = disabled && disabledReason ? `${field.id}-disabled-reason` : undefined;

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files ? Array.from(e.target.files) : [];
    e.target.value = '';
    if (files.length === 0) return;

    if (!formId) {
      setUploadError('This form is not ready for uploads yet');
      return;
    }

    setUploading(true);
    setUploadError(null);

    try {
      const results = await backend.uploadFiles({ formId, fieldId: field.id }, files);
      onChange(field.multiple ? results : results[0]);
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Failed to upload file');
    } finally {
      setUploading(false);
    }
  };

  const handleRemove = (index: number) => {
    if (field.multiple) {
      const next = uploaded.filter((_, i) => i !== index);
      onChange(next);
    } else {
      onChange(null);
    }
  };

  return (
    <div className="flex flex-col gap-1.5">
      <Input
        id={field.id}
        type="file"
        aria-label={field.label}
        onChange={handleChange}
        accept={field.accept}
        multiple={field.multiple}
        disabled={disabled || uploading}
        aria-invalid={!!uploadError || !!invalid}
        aria-describedby={reasonId}
      />

      {reasonId && (
        <p id={reasonId} className="text-xs text-muted-foreground">
          {disabledReason}
        </p>
      )}
      {uploading && <p className="text-xs text-muted-foreground">Uploading...</p>}
      {uploadError && <FieldError>{uploadError}</FieldError>}

      {uploaded.length > 0 && (
        <ul className="flex flex-col gap-1">
          {uploaded.map((file, index) => (
            <li
              key={`${file.path}-${index}`}
              className="flex items-center justify-between gap-2 rounded-md border border-border bg-card py-1 pr-1 pl-3"
            >
              <span className="truncate font-mono text-xs">{file.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => handleRemove(index)}
                aria-label={`Remove ${file.name}`}
              >
                Remove
              </Button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
