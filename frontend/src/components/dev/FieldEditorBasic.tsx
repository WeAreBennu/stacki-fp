// Field Editor - Basic Properties
// Always visible: label, type, ID, placeholder, help text

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FormField, FieldType } from '@/lib/forms/types';
import { generateFieldId, uniqueFieldId } from '@/lib/forms/fieldUtils';
import { FieldConfidentialToggle } from './FieldConfidentialToggle';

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
  { value: 'radio', label: 'Radio Buttons' },
  { value: 'checkbox', label: 'Checkboxes' },
  { value: 'textarea', label: 'Text Area' },
  { value: 'file', label: 'File Upload' },
  { value: 'unit', label: 'Unit (Number + Unit)' },
  { value: 'group', label: 'Repeatable Rows (Group)' },
];

// Changing a field to a group gives it an empty child list and the default
// row limits (1 to 25 rows).
function changeType(field: FormField, type: FieldType): FormField {
  if (type !== 'group') return { ...field, type };
  return { ...field, type, children: field.children ?? [], minRows: field.minRows ?? 1, maxRows: field.maxRows ?? 25 };
}

export function FieldEditorBasic({ field, takenIds, onUpdate, allowGroup = true }: FieldEditorBasicProps) {
  const types = FIELD_TYPES.filter((type) => allowGroup || type.value !== 'group');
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
          <Label htmlFor={labelId} className="text-xs">Label *</Label>
          <Input
            id={labelId}
            value={field.label}
            onChange={(e) => changeLabel(e.target.value)}
            placeholder="Field Label"
            className="bg-white"
          />
        </div>
        <div>
          <Label htmlFor={typeId} className="text-xs">Type</Label>
          <Select
            value={field.type}
            onValueChange={(value) => onUpdate(changeType(field, value as FieldType))}
          >
            <SelectTrigger id={typeId} className="bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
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
            className="bg-white font-mono text-sm"
          />
          {duplicate && (
            <p id={`${idInputId}-error`} className="text-xs text-destructive mt-1">
              Another field in this form already uses this ID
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
            className="bg-white"
          />
        </div>
      </div>

      {/* Row 3: Help Text */}
      <div>
        <Label htmlFor={helpId} className="text-xs">Help Text</Label>
        <Input
          id={helpId}
          value={field.helpText || ''}
          onChange={(e) => onUpdate({ ...field, helpText: e.target.value })}
          placeholder="Optional help text"
          className="bg-white"
        />
      </div>

      <FieldConfidentialToggle
        fieldId={field.id}
        checked={!!field.confidential}
        onChange={(confidential) => onUpdate({ ...field, confidential })}
      />
    </div>
  );
}
