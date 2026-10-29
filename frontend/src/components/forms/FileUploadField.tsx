// Uploads selected files to Supabase Storage immediately on selection, so
// only serializable {path, name, size} metadata ever lands in form_data -
// a raw browser File has no enumerable properties and JSON.stringify was
// silently turning every upload into `{}` on both autosave and submit.

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/db/supabase';
import { uploadBuildSheetFile } from '@/lib/storage/buildSheetUploads';
import type { FormField, UploadedFileRef } from '@/lib/forms/types';
import { FieldError } from './FieldError';

interface FileUploadFieldProps {
  field: FormField;
  value: UploadedFileRef | UploadedFileRef[] | null | undefined;
  onChange: (value: UploadedFileRef | UploadedFileRef[] | null) => void;
  formId?: string;
  disabled?: boolean;
}

export function FileUploadField({ field, value, onChange, formId, disabled }: FileUploadFieldProps) {
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const uploaded = Array.isArray(value) ? value : value ? [value] : [];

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
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        throw new Error('You must be signed in to upload files');
      }

      const results = await Promise.all(
        files.map((file) => uploadBuildSheetFile(user.id, formId, field.id, file))
      );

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
        aria-invalid={!!uploadError}
      />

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
