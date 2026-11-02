// Field Editor - Options
// Options for select/radio/checkbox and units for unit fields

import type { FormField, SelectOption, UnitOption } from '@/lib/forms/types';
import { OptionListEditor } from './OptionListEditor';
import { mixedUnitFamilies } from '@/lib/forms/unitCatalog';

interface FieldEditorOptionsProps {
  field: FormField;
  onUpdate: (field: FormField) => void;
}

const OPTION_COLUMNS = [
  { key: 'label', label: 'Label', placeholder: 'Option label' },
  { key: 'value', label: 'Value', placeholder: 'option_value' },
];

const UNIT_COLUMNS = [
  { key: 'label', label: 'Label', placeholder: 'Millimeters' },
  { key: 'value', label: 'Value', placeholder: 'mm' },
  { key: 'conversionFactor', label: 'Factor', type: 'number' as const, placeholder: '1' },
];

// True if this field type has options or units to edit.
export function hasOptionsEditor(field: FormField): boolean {
  return ['select', 'radio', 'checkbox', 'unit'].includes(field.type);
}

export function FieldEditorOptions({ field, onUpdate }: FieldEditorOptionsProps) {
  const needsOptions = ['select', 'radio', 'checkbox'].includes(field.type);
  const needsUnits = field.type === 'unit';

  if (!needsOptions && !needsUnits) return null;
  // Saving is refused too (validation.ts); this says why while editing.
  const mixed = needsUnits ? mixedUnitFamilies(field.units || []) : [];

  return (
    <div className="space-y-4">
      {needsOptions && (
        <OptionListEditor
          label="Options"
          rows={field.options || []}
          columns={OPTION_COLUMNS}
          onChange={options => onUpdate({ ...field, options: options as SelectOption[] })}
        />
      )}

      {needsUnits && (
        <OptionListEditor
          label="Units"
          rows={field.units || []}
          columns={UNIT_COLUMNS}
          onChange={units => onUpdate({ ...field, units: units as UnitOption[] })}
        />
      )}

      {mixed.length > 0 && (
        <p role="alert" className="text-xs text-destructive">
          These units mix {mixed.join(' and ')}. All units of a field must measure the same thing.
        </p>
      )}
    </div>
  );
}
