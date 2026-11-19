// Field Editor - Basic Properties
// Always visible: label, type, ID, placeholder, help text

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FormField, FieldType } from '@/lib/forms/types';
import { generateFieldId, uniqueFieldId } from '@/lib/forms/fieldUtils';

interface FieldEditorBasicProps {
  field: FormField;
  // Ids of every other field in this form (all steps).
  takenIds: string[];
  onUpdate: (field: FormField) => void;
  // Group children may not be groups themselves.
  allowGroup?: boolean;
}

const FIELD_TYPES: { value: FieldType; label: string }[] = [
  { value: 'text', label: 'Text' },
  { value: 'number', label: 'Number' },
  { value: 'email', label: 'Email' },
  { value: 'tel', label: 'Phone' },
  { value: 'date', label: 'Date' },
  { value: 'select', label: 'Dropdown' },
  { value: 'radio', label: 'Radio buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'textarea', label: 'Text area' },
  { value: 'file', label: 'File upload' },
  { value: 'unit', label: 'Unit (number + unit)' },
  { value: 'group', label: 'Repeatable rows (group)' },
  { value: 'info', label: 'Info block (no answer)' },
];

// Group children may be neither groups nor info blocks (validation.ts).
const TOP_LEVEL_ONLY: ReadonlySet<FieldType> = new Set(['group', 'info']);

// Changing a field to a group gives it an empty child list and the default
// row limits (1 to 25 rows).
function changeType(field: FormField, type: FieldType): FormField {
  if (type !== 'group') return { ...field, type };
  return { ...field, type, children: field.children ?? [], minRows: field.minRows ?? 1, maxRows: field.maxRows ?? 25 };
}

export function FieldEditorBasic({ field, takenIds, onUpdate, allowGroup = true }: FieldEditorBasicProps) {
  const types = FIELD_TYPES.filter((type) => allowGroup || !TOP_LEVEL_ONLY.has(type.value));
  const labelId = `field-label-${field.id}`;
  const idInputId = `field-id-${field.id}`;
  const typeId = `field-type-${field.id}`;
  const placeholderId = `field-placeholder-${field.id}`;
  const helpId = `field-help-${field.id}`;
  const duplicate = takenIds.includes(field.id);

  // A new field's id follows its label (unique within the form). Saved
  // fields keep their id, since submissions and conditions reference it.
  const changeLabel = (label: string) =>
    onUpdate({
      ...field,
      label,
      ...(field.idAuto ? { id: uniqueFieldId(generateFieldId(label), takenIds) } : {}),
    });

  return (
    <div className="space-y-3">
      {/* Row 1: Label and Type */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={labelId} className="text-xs">
            Label
            <span className="ml-0.5 text-destructive" aria-hidden="true">*</span>
          </Label>
          <Input
            id={labelId}
            value={field.label}
            onChange={(e) => changeLabel(e.target.value)}
            placeholder="Field label"
            className="bg-card"
          />
        </div>
        <div>
          <Label htmlFor={typeId} className="text-xs">Type</Label>
          <Select
            value={field.type}
            onValueChange={(value) => onUpdate(changeType(field, value as FieldType))}
          >
            <SelectTrigger id={typeId} className="bg-card">
              <SelectValue />
            </SelectTrigger>
            {/* Twelve types are taller than the room above or below the trigger,
                so the list opens beside it, shifts up or down to stay on screen,
                and grows wider than the trigger to fit the longest label. */}
            <SelectContent
              side="right"
              align="start"
              alignItemWithTrigger={false}
              collisionAvoidance={{ side: 'flip', align: 'shift' }}
              className="w-auto min-w-(--anchor-width)"
            >
              {types.map((type) => (
                <SelectItem key={type.value} value={type.value}>
                  {type.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Row 2: ID and Placeholder */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={idInputId} className="text-xs">Field ID</Label>
          <Input
            id={idInputId}
            value={field.id}
            onChange={(e) => onUpdate({ ...field, id: e.target.value, idAuto: false })}
            placeholder="field_id"
            aria-invalid={duplicate}
            aria-describedby={duplicate ? `${idInputId}-error` : undefined}
            className="bg-card font-mono text-sm"
          />
          {duplicate && (
            <p id={`${idInputId}-error`} className="mt-1 text-xs font-semibold text-destructive">
              Another field in this form already uses this ID.
            </p>
          )}
        </div>
        <div>
          <Label htmlFor={placeholderId} className="text-xs">Placeholder</Label>
          <Input
            id={placeholderId}
            value={field.placeholder || ''}
            onChange={(e) => onUpdate({ ...field, placeholder: e.target.value })}
            placeholder="Optional placeholder"
            className="bg-card"
          />
        </div>
      </div>

      {/* Row 3: Help text */}
      <div>
        <Label htmlFor={helpId} className="text-xs">Help text</Label>
        <Input
          id={helpId}
          value={field.helpText || ''}
          onChange={(e) => onUpdate({ ...field, helpText: e.target.value })}
          placeholder="Optional help text"
          className="bg-card"
        />
      </div>
    </div>
  );
}
