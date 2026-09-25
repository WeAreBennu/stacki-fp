// Uploads selected files to Supabase Storage immediately on selection, so
// only serializable {path, name, size} metadata ever lands in form_data -
// a raw browser File has no enumerable properties and JSON.stringify was
// silently turning every upload into `{}` on both autosave and submit.

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { supabase } from '@/lib/db/supabase';
import { uploadBuildSheetFile } from '@/lib/storage/buildSheetUploads';
import { uploadConfidentialFile } from '@/lib/storage/confidentialUploads';
import type { FormField, UploadedFileRef } from '@/lib/forms/types';

interface FileUploadFieldProps {
  field: FormField;
  value: UploadedFileRef | UploadedFileRef[] | null | undefined;
  onChange: (value: UploadedFileRef | UploadedFileRef[] | null) => void;
  formId?: string;
  disabled?: boolean;
}

// Confidential fields upload through the server, which encrypts the file;
// other fields upload straight to the user's own storage folder.
async function uploadFiles(field: FormField, formId: string, files: File[]): Promise<UploadedFileRef[]> {
  if (field.confidential) {
    return Promise.all(files.map((file) => uploadConfidentialFile(formId, field.id, file)));
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    throw new Error('You must be signed in to upload files');
  }

  return Promise.all(files.map((file) => uploadBuildSheetFile(user.id, formId, field.id, file)));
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
      const results = await uploadFiles(field, formId, files);
      onChange(field.multiple ? results : results[0] ?? null);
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
    <div className="space-y-2">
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

      {uploading && <p className="text-sm text-muted-foreground">Uploading...</p>}
      {uploadError && <p className="text-sm text-red-600">{uploadError}</p>}

      {uploaded.length > 0 && (
        <ul className="space-y-1">
          {uploaded.map((file, index) => (
            <li
              key={`${file.path}-${index}`}
              className="flex items-center justify-between rounded-md border border-input bg-background px-3 py-2 text-sm"
            >
              <span className="truncate">{file.name}</span>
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
