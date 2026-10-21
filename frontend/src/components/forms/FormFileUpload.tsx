import { FormField } from './FormField';
import { useState, useRef } from 'react';
import { Button } from '@/components/ui/button';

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

  return (
    <FormField label={label} name={name} required={required} helpText={helpText} error={displayError}>
      <div className="space-y-2">
        <div
          className={`relative border-2 border-dashed rounded-lg p-6 transition-colors ${
            dragActive
              ? 'border-primary bg-primary/5'
              : 'border-input hover:border-primary/50'
          }`}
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
            onChange={handleChange}
            className="sr-only"
            aria-label={`${label} file input`}
            aria-describedby={displayError ? `${name}-error` : undefined}
          />
          <div className="text-center">
            <svg
              className="mx-auto h-12 w-12 text-muted-foreground"
              stroke="currentColor"
              fill="none"
              viewBox="0 0 48 48"
              aria-hidden="true"
            >
              <path
                d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            <div className="mt-4 flex text-sm leading-6 text-muted-foreground">
              <Button
                type="button"
                variant="link"
                onClick={handleClick}
                className="relative cursor-pointer font-semibold text-primary focus-within:outline-none focus-within:ring-2 focus-within:ring-primary focus-within:ring-offset-2 hover:text-primary/80"
              >
                Upload {multiple ? 'files' : 'a file'}
              </Button>
              <p className="pl-1">or drag and drop</p>
            </div>
            {accept && (
              <p className="text-xs leading-5 text-muted-foreground">
                {accept.split(',').join(', ')}
              </p>
            )}
            {maxSize && (
              <p className="text-xs leading-5 text-muted-foreground">
                Max size: {formatFileSize(maxSize)}
              </p>
            )}
          </div>
        </div>

        {value.length > 0 && (
          <ul className="space-y-2" role="list" aria-label="Uploaded files">
            {value.map((file, index) => (
              <li
                key={`${file.name}-${index}`}
                className="flex items-center justify-between rounded-md border border-input bg-background px-3 py-2"
              >
                <div className="flex items-center gap-2 min-w-0">
                  <svg
                    className="h-5 w-5 flex-shrink-0 text-muted-foreground"
                    fill="currentColor"
                    viewBox="0 0 20 20"
                    aria-hidden="true"
                  >
                    <path
                      fillRule="evenodd"
                      d="M15.621 4.379a3 3 0 00-4.242 0l-7 7a3 3 0 004.241 4.243h.001l.497-.5a.75.75 0 011.064 1.057l-.498.501-.002.002a4.5 4.5 0 01-6.364-6.364l7-7a4.5 4.5 0 016.368 6.36l-3.455 3.553A2.625 2.625 0 119.52 9.52l3.45-3.451a.75.75 0 111.061 1.06l-3.45 3.451a1.125 1.125 0 001.587 1.595l3.454-3.553a3 3 0 000-4.242z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">
                      {file.name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {formatFileSize(file.size)}
                    </p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => handleRemove(index)}
                  aria-label={`Remove ${file.name}`}
                  className="ml-2 flex-shrink-0"
                >
                  <svg
                    className="h-4 w-4"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                    aria-hidden="true"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M6 18L18 6M6 6l12 12"
                    />
                  </svg>
                </Button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </FormField>
  );
}
