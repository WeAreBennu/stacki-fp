import { FormField } from './FormField';
import { useState, useRef } from 'react';
import { Paperclip, Upload, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';

interface FormFileUploadProps {
  label: string;
  name: string;
  accept?: string;
  multiple?: boolean;
  maxSize?: number;
  maxFiles?: number;
  value?: File[];
  onChange: (files: File[]) => void;
  required?: boolean;
  helpText?: string;
  error?: string;
  disabled?: boolean;
  disabledReason?: string;
}

export function FormFileUpload({
  label,
  name,
  accept,
  multiple = false,
  maxSize,
  maxFiles = 10,
  value = [],
  onChange,
  required,
  helpText,
  error,
  disabled = false,
  disabledReason,
}: FormFileUploadProps) {
  const [dragActive, setDragActive] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const validateFiles = (files: File[]): string | null => {
    if (!multiple && files.length > 1) {
      return 'Only one file is allowed';
    }

    if (maxFiles && files.length > maxFiles) {
      return `Maximum ${maxFiles} files allowed`;
    }

    if (maxSize) {
      const oversizedFile = files.find(file => file.size > maxSize);
      if (oversizedFile) {
        const maxSizeMB = (maxSize / (1024 * 1024)).toFixed(2);
        return `File "${oversizedFile.name}" exceeds maximum size of ${maxSizeMB}MB`;
      }
    }

    return null;
  };

  const handleFiles = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;

    const filesArray = Array.from(fileList);
    const validationErr = validateFiles(filesArray);

    if (validationErr) {
      setValidationError(validationErr);
      return;
    }

    setValidationError(null);
    onChange(filesArray);
  };

  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (disabled) return;
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true);
    } else {
      // Only dragenter, dragover and dragleave are bound to this handler.
      setDragActive(false);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setDragActive(false);
    if (disabled) return;
    handleFiles(e.dataTransfer.files);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    handleFiles(e.target.files);
  };

  const handleRemove = (index: number) => {
    const newFiles = value.filter((_, i) => i !== index);
    onChange(newFiles);
  };

  const handleClick = () => {
    inputRef.current?.click();
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const displayError = validationError || error;
  const reasonId = disabled && disabledReason ? `${name}-disabled-reason` : undefined;
  const describedBy = [displayError ? `${name}-error` : '', reasonId ?? ''].filter(Boolean).join(' ') || undefined;

  return (
    <FormField label={label} name={name} required={required} helpText={helpText} error={displayError}>
      <div className="flex flex-col gap-2">
        <div
          className={cn(
            'relative rounded-lg border border-dashed p-6 transition-colors duration-150',
            disabled
              ? 'cursor-not-allowed border-input bg-muted/40 opacity-60'
              : dragActive
                ? 'border-primary bg-accent'
                : 'border-input hover:border-primary'
          )}
          onDragEnter={handleDrag}
          onDragLeave={handleDrag}
          onDragOver={handleDrag}
          onDrop={handleDrop}
        >
          <input
            ref={inputRef}
            type="file"
            id={name}
            accept={accept}
            multiple={multiple}
            disabled={disabled}
            onChange={handleChange}
            className="sr-only"
            aria-label={`${label} file input`}
            aria-describedby={describedBy}
          />
          <div className="flex flex-col items-center gap-1 text-center text-muted-foreground">
            <Upload className="size-4" aria-hidden="true" />
            <div className="flex flex-wrap items-center justify-center gap-1 text-sm">
              <Button
                type="button"
                variant="link"
                disabled={disabled}
                onClick={handleClick}
                className="h-auto p-0 font-semibold"
              >
                Upload {multiple ? 'files' : 'a file'}
              </Button>
              <p>or drag and drop</p>
            </div>
            {accept && (
              <p className="font-mono text-xs">
                {accept.split(',').join(', ')}
              </p>
            )}
            {maxSize && (
              <p className="text-xs">
                Max size: {formatFileSize(maxSize)}
              </p>
            )}
          </div>
        </div>

        {reasonId && (
          <p id={reasonId} className="text-xs text-muted-foreground">
            {disabledReason}
          </p>
        )}

        {value.length > 0 && (
          <ul className="flex flex-col gap-1" role="list" aria-label="Uploaded files">
            {value.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-center justify-between gap-2 rounded-md border border-border bg-card py-1 pr-1 pl-3"
              >
                <div className="flex min-w-0 items-center gap-2">
                  <Paperclip className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-mono text-xs text-foreground">
                      {file.name}
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => handleRemove(index)}
                  aria-label={`Remove ${file.name}`}
                  className="shrink-0"
                >
                  <X className="size-4" aria-hidden="true" />
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  );
}
