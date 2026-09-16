// Field Editor - Validation
// Validation rules: required, min, max

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import type { FormField } from '@/lib/forms/types';

interface FieldEditorValidationProps {
  field: FormField;
  onUpdate: (field: FormField) => void;
}

export function FieldEditorValidation({ field, onUpdate }: FieldEditorValidationProps) {
  return (
    <div className="space-y-3">
      <Label className="text-xs font-semibold">Validation</Label>
      
      {/* Required */}
      <div className="flex items-center space-x-2">
        <Checkbox
          id={`${field.id}-required`}
          checked={field.validation?.required || false}
          onCheckedChange={(checked) =>
            onUpdate({
              ...field,
              validation: { ...field.validation, required: !!checked },
            })
          }
        />
        <Label htmlFor={`${field.id}-required`} className="text-sm">
          Required field
        </Label>
      </div>

      {/* Min/Max for numbers */}
      {field.type === 'number' && (
        <div className="grid grid-cols-2 gap-2">
          <div>
            <Label htmlFor={`${field.id}-min`} className="text-xs">Min</Label>
            <Input
              id={`${field.id}-min`}
              type="number"
              value={field.validation?.min || ''}
              onChange={(e) =>
                onUpdate({
                  ...field,
                  validation: {
                    ...field.validation,
                    min: e.target.value ? Number(e.target.value) : undefined,
                  },
                })
              }
              className="bg-white"
              placeholder="Min value"
            />
          </div>
          <div>
            <Label htmlFor={`${field.id}-max`} className="text-xs">Max</Label>
            <Input
              id={`${field.id}-max`}
              type="number"
              value={field.validation?.max || ''}
              onChange={(e) =>
                onUpdate({
                  ...field,
                  validation: {
                    ...field.validation,
                    max: e.target.value ? Number(e.target.value) : undefined,
                  },
                })
              }
              className="bg-white"
              placeholder="Max value"
            />
          </div>
        </div>
      )}
    </div>
  );
}
