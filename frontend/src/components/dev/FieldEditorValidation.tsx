// Field Editor Validation Tab
// Configure validation rules with custom error messages

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import type { FormField } from '@/lib/forms/types';

interface FieldEditorValidationProps {
  field: FormField;
  onUpdate: (field: FormField) => void;
}

export function FieldEditorValidation({ field, onUpdate }: FieldEditorValidationProps) {
  const isNumberField = field.type === 'number';
  const isTextField = ['text', 'email', 'tel', 'textarea'].includes(field.type);

  const updateValidation = (key: string, value: any) => {
    onUpdate({
      ...field,
      validation: {
        ...field.validation,
        [key]: value,
      },
    });
  };

  const getDefaultMessage = (rule: string): string => {
    switch (rule) {
      case 'required':
        return 'This field is required';
      case 'min':
        return `Value must be at least ${field.validation?.min}`;
      case 'max':
        return `Value must be at most ${field.validation?.max}`;
      case 'pattern':
        return 'Invalid format';
      default:
        return '';
    }
  };

  return (
    <div className="space-y-4">
      <Label className="text-xs font-semibold">Validation</Label>

      {/* Required */}
      <div className="space-y-2">
        <div className="flex items-center space-x-2">
          <Checkbox
            id={`${field.id}-required`}
            checked={field.validation?.required || false}
            onCheckedChange={(checked) => updateValidation('required', checked)}
          />
          <Label
            htmlFor={`${field.id}-required`}
            className="text-sm font-medium cursor-pointer"
          >
            Required field
          </Label>
        </div>
        
        {field.validation?.required && (
          <div className="ml-6 space-y-1">
            <Label className="text-xs text-gray-600">Custom error message</Label>
            <Input
              value={field.validation?.requiredMessage || ''}
              onChange={(e) => updateValidation('requiredMessage', e.target.value)}
              placeholder={getDefaultMessage('required')}
              className="text-sm"
            />
            <p className="text-xs text-gray-500">
              Leave blank to use default: "{getDefaultMessage('required')}"
            </p>
          </div>
        )}
      </div>

      {/* Min/Max for numbers */}
      {isNumberField && (
        <>
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-xs">Min</Label>
                <Input
                  type="number"
                  value={field.validation?.min ?? ''}
                  onChange={(e) => {
                    const value = e.target.value === '' ? undefined : Number(e.target.value);
                    updateValidation('min', value);
                  }}
                  placeholder="No minimum"
                  className="text-sm"
                />
              </div>
              <div>
                <Label className="text-xs">Max</Label>
                <Input
                  type="number"
                  value={field.validation?.max ?? ''}
                  onChange={(e) => {
                    const value = e.target.value === '' ? undefined : Number(e.target.value);
                    updateValidation('max', value);
                  }}
                  placeholder="No maximum"
                  className="text-sm"
                />
              </div>
            </div>
            
            {field.validation?.min !== undefined && (
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Min error message</Label>
                <Input
                  value={field.validation?.minMessage || ''}
                  onChange={(e) => updateValidation('minMessage', e.target.value)}
                  placeholder={getDefaultMessage('min')}
                  className="text-sm"
                />
              </div>
            )}
            
            {field.validation?.max !== undefined && (
              <div className="space-y-1">
                <Label className="text-xs text-gray-600">Max error message</Label>
                <Input
                  value={field.validation?.maxMessage || ''}
                  onChange={(e) => updateValidation('maxMessage', e.target.value)}
                  placeholder={getDefaultMessage('max')}
                  className="text-sm"
                />
              </div>
            )}
          </div>
        </>
      )}

      {/* Pattern validation for text fields */}
      {isTextField && (
        <div className="space-y-2">
          <div>
            <Label className="text-xs">Pattern (regex)</Label>
            <Input
              value={field.validation?.pattern || ''}
              onChange={(e) => updateValidation('pattern', e.target.value)}
              placeholder="e.g., ^[A-Z0-9]+$"
              className="text-sm font-mono"
            />
            <p className="text-xs text-gray-500 mt-1">
              Regular expression to validate input format
            </p>
          </div>
          
          {field.validation?.pattern && (
            <div className="space-y-1">
              <Label className="text-xs text-gray-600">Pattern error message</Label>
              <Input
                value={field.validation?.patternMessage || ''}
                onChange={(e) => updateValidation('patternMessage', e.target.value)}
                placeholder={getDefaultMessage('pattern')}
                className="text-sm"
              />
            </div>
          )}
        </div>
      )}

      {/* Common validation patterns */}
      {isTextField && (
        <div className="space-y-2">
          <Label className="text-xs text-gray-600">Quick patterns</Label>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                updateValidation('pattern', '^[A-Za-z\\s]+$');
                updateValidation('patternMessage', 'Only letters and spaces allowed');
              }}
              className="text-xs px-2 py-1 border rounded hover:bg-gray-50 text-left"
            >
              Letters only
            </button>
            <button
              type="button"
              onClick={() => {
                updateValidation('pattern', '^[0-9]+$');
                updateValidation('patternMessage', 'Only numbers allowed');
              }}
              className="text-xs px-2 py-1 border rounded hover:bg-gray-50 text-left"
            >
              Numbers only
            </button>
            <button
              type="button"
              onClick={() => {
                updateValidation('pattern', '^[A-Z0-9]+$');
                updateValidation('patternMessage', 'Only uppercase letters and numbers');
              }}
              className="text-xs px-2 py-1 border rounded hover:bg-gray-50 text-left"
            >
              Uppercase + numbers
            </button>
            <button
              type="button"
              onClick={() => {
                updateValidation('pattern', '^\\d{3}-\\d{3}-\\d{4}$');
                updateValidation('patternMessage', 'Format: 123-456-7890');
              }}
              className="text-xs px-2 py-1 border rounded hover:bg-gray-50 text-left"
            >
              Phone (US)
            </button>
          </div>
        </div>
      )}

      {/* Validation summary */}
      {(field.validation?.required || 
        field.validation?.min !== undefined || 
        field.validation?.max !== undefined || 
        field.validation?.pattern) && (
        <div className="bg-blue-50 border border-blue-200 rounded p-3 space-y-1">
          <p className="text-xs font-semibold text-blue-900">Validation Rules:</p>
          <ul className="text-xs text-blue-800 space-y-1">
            {field.validation?.required && (
              <li>• Required: {field.validation?.requiredMessage || getDefaultMessage('required')}</li>
            )}
            {field.validation?.min !== undefined && (
              <li>• Min {field.validation.min}: {field.validation?.minMessage || getDefaultMessage('min')}</li>
            )}
            {field.validation?.max !== undefined && (
              <li>• Max {field.validation.max}: {field.validation?.maxMessage || getDefaultMessage('max')}</li>
            )}
            {field.validation?.pattern && (
              <li>• Pattern: {field.validation?.patternMessage || getDefaultMessage('pattern')}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
