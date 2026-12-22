// Field Editor Validation Tab
// Configure validation rules with custom error messages

import { Label } from '@/components/ui/label';
import { eyebrow } from '@/components/ui/traveler';
import { Input } from '@/components/ui/input';
import { Checkbox } from '@/components/ui/checkbox';
import type { FieldValidation, FormField } from '@/lib/forms/types';
import { QUICK_TEXT_PATTERNS } from '@/lib/forms/quickPatterns';
import { FieldEditorLimits, defaultLimitMessage, limitUnitOf } from './FieldEditorLimits';

interface FieldEditorValidationProps {
  field: FormField;
  onUpdate: (field: FormField) => void;
}

export function FieldEditorValidation({ field, onUpdate }: FieldEditorValidationProps) {
  const isNumberField = field.type === 'number' || field.type === 'unit';
  const isTextField = ['text', 'email', 'tel', 'textarea'].includes(field.type);

  const patchValidation = (patch: Partial<FieldValidation>) => {
    onUpdate({
      ...field,
      validation: {
        ...field.validation,
        ...patch,
      },
    });
  };
  const updateValidation = (key: string, value: any) => patchValidation({ [key]: value });

  const getDefaultMessage = (rule: 'required' | 'min' | 'max' | 'pattern'): string => {
    switch (rule) {
      case 'required':
        return 'This field is required';
      case 'min':
      case 'max':
        return defaultLimitMessage(field, rule);
      case 'pattern':
        return 'Invalid format';
    }
  };

  const limitSuffix = (limit: 'min' | 'max') => {
    const unit = limitUnitOf(field, limit);
    return unit ? ` ${unit}` : '';
  };

  return (
    <div className="space-y-4">
      <Label className={eyebrow}>Validation</Label>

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
            <Label className="text-xs text-muted-foreground">Custom error message</Label>
            <Input
              value={field.validation?.requiredMessage || ''}
              onChange={(e) => updateValidation('requiredMessage', e.target.value)}
              placeholder={getDefaultMessage('required')}
              aria-label="Custom error message"
              className="text-sm"
            />
            <p className="text-xs text-muted-foreground">
              Leave blank to use the default: "{getDefaultMessage('required')}"
            </p>
          </div>
        )}
      </div>

      {/* Min/Max for number and unit fields */}
      {isNumberField && <FieldEditorLimits field={field} updateValidation={patchValidation} />}

      {field.type === 'number' && (
        <div className="flex items-center space-x-2">
          <Checkbox
            id={`${field.id}-integer`}
            checked={field.validation?.integer || false}
            onCheckedChange={(checked) => updateValidation('integer', checked)}
          />
          <Label htmlFor={`${field.id}-integer`} className="text-sm font-medium cursor-pointer">
            Whole numbers only
          </Label>
        </div>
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
              aria-label="Pattern (regex)"
              className="text-sm font-mono"
            />
            <p className="mt-1 text-xs text-muted-foreground">
              A regular expression the answer must match.
            </p>
          </div>
          
          {field.validation?.pattern && (
            <div className="space-y-1">
              <Label className="text-xs text-muted-foreground">Pattern error message</Label>
              <Input
                value={field.validation?.patternMessage || ''}
                onChange={(e) => updateValidation('patternMessage', e.target.value)}
                placeholder={getDefaultMessage('pattern')}
                aria-label="Pattern error message"
                className="text-sm"
              />
            </div>
          )}
        </div>
      )}

      {/* Common validation patterns */}
      {isTextField && (
        <div className="space-y-2">
          <Label className="text-xs text-muted-foreground">Quick patterns</Label>
          <div className="grid grid-cols-2 gap-2">
            {QUICK_TEXT_PATTERNS.map(preset => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  updateValidation('pattern', preset.pattern);
                  updateValidation('patternMessage', preset.message);
                }}
                className="rounded-sm border border-input bg-card px-2 py-1 text-left text-xs shadow-xs transition-colors hover:bg-accent"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Validation summary */}
      {(field.validation?.required || 
        field.validation?.min !== undefined || 
        field.validation?.max !== undefined || 
        field.validation?.integer ||
        field.validation?.pattern) && (
        <div className="space-y-1 rounded-md border border-border bg-muted p-3">
          <p className={eyebrow}>Validation rules</p>
          <ul className="list-disc space-y-1 pl-4 text-xs text-foreground">
            {field.validation?.required && (
              <li>Required: {field.validation?.requiredMessage || getDefaultMessage('required')}</li>
            )}
            {field.validation?.min !== undefined && (
              <li>Min {field.validation.min}{limitSuffix('min')}: {field.validation?.minMessage || getDefaultMessage('min')}</li>
            )}
            {field.validation?.max !== undefined && (
              <li>Max {field.validation.max}{limitSuffix('max')}: {field.validation?.maxMessage || getDefaultMessage('max')}</li>
            )}
            {field.validation?.integer && <li>Whole numbers only</li>}
            {field.validation?.pattern && (
              <li>Pattern: {field.validation?.patternMessage || getDefaultMessage('pattern')}</li>
            )}
          </ul>
        </div>
      )}
    </div>
  );
}
