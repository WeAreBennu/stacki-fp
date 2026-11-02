// Clickable quick-add affordances: instantly add a condition for a field,
// or a regex condition from a common preset

import { Label } from '@/components/ui/label';
import { QUICK_TEXT_PATTERNS, type QuickPattern } from '@/lib/forms/quickPatterns';
import { fieldPath, type AvailableField } from './conditionalLogicShared';

interface ConditionQuickAddProps {
  availableFields: AvailableField[];
  onAddField: (field: AvailableField) => void;
  onAddRegex: (preset: QuickPattern) => void;
}

export function ConditionQuickAdd({ availableFields, onAddField, onAddRegex }: ConditionQuickAddProps) {
  if (availableFields.length === 0) return null;

  return (
    <div className="space-y-2">
      <div>
        <Label className="text-xs text-muted-foreground">Quick add field</Label>
        <div className="flex flex-wrap gap-2 mt-1">
          {availableFields.map(field => (
            <button
              key={fieldPath(field)}
              type="button"
              onClick={() => onAddField(field)}
              className="rounded-sm border border-input bg-card px-2 py-1 text-xs shadow-xs transition-colors hover:bg-accent"
            >
              {field.fieldLabel}
            </button>
          ))}
        </div>
      </div>

      <div>
        <Label className="text-xs text-muted-foreground">Quick add regex</Label>
        <div className="flex flex-wrap gap-2 mt-1">
          {QUICK_TEXT_PATTERNS.map(preset => (
            <button
              key={preset.label}
              type="button"
              onClick={() => onAddRegex(preset)}
              className="rounded-sm border border-input bg-card px-2 py-1 font-mono text-xs shadow-xs transition-colors hover:bg-accent"
            >
              {preset.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
