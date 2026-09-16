// Field Editor - Options
// Options for select/radio/checkbox and units for unit fields

import { Label } from '@/components/ui/label';
import type { FormField } from '@/lib/forms/types';

interface FieldEditorOptionsProps {
  field: FormField;
  onUpdate: (field: FormField) => void;
}

export function FieldEditorOptions({ field, onUpdate }: FieldEditorOptionsProps) {
  const needsOptions = ['select', 'radio', 'checkbox'].includes(field.type);
  const needsUnits = field.type === 'unit';

  if (!needsOptions && !needsUnits) return null;

  return (
    <div className="space-y-2">
      {needsOptions && (
        <div>
          <Label className="text-xs">
            Options (one per line: value|label)
          </Label>
          <textarea
            value={
              field.options
                ?.map((opt) => `${opt.value}|${opt.label}`)
                .join('\n') || ''
            }
            onChange={(e) => {
              const lines = e.target.value.split('\n');
              const options = lines
                .filter((line) => line.trim())
                .map((line) => {
                  const [value, label] = line.split('|');
                  return {
                    value: value.trim(),
                    label: (label || value).trim(),
                  };
                });
              onUpdate({ ...field, options });
            }}
            rows={4}
            className="w-full p-2 border rounded bg-white font-mono text-xs"
            placeholder="option1|Option 1&#10;option2|Option 2"
          />
        </div>
      )}

      {needsUnits && (
        <div>
          <Label className="text-xs">
            Units (one per line: value|label|factor)
          </Label>
          <textarea
            value={
              field.units
                ?.map((unit) => `${unit.value}|${unit.label}|${unit.conversionFactor || 1}`)
                .join('\n') || ''
            }
            onChange={(e) => {
              const lines = e.target.value.split('\n');
              const units = lines
                .filter((line) => line.trim())
                .map((line) => {
                  const [value, label, factor] = line.split('|');
                  return {
                    value: value.trim(),
                    label: (label || value).trim(),
                    conversionFactor: factor ? Number(factor) : 1,
                  };
                });
              onUpdate({ ...field, units });
            }}
            rows={3}
            className="w-full p-2 border rounded bg-white font-mono text-xs"
            placeholder="mm|Millimeters|1&#10;cm|Centimeters|10"
          />
        </div>
      )}
    </div>
  );
}
