// Field Editor - Basic Properties
// Always visible: label, type, ID, placeholder, help text

import { useState, useEffect } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import type { FormField, FieldType } from '@/lib/forms/types';
import { generateFieldId } from '@/lib/forms/fieldUtils';

interface FieldEditorBasicProps {
  field: FormField;
  onUpdate: (field: FormField) => void;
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
];

export function FieldEditorBasic({ field, onUpdate }: FieldEditorBasicProps) {
  const [idManuallyEdited, setIdManuallyEdited] = useState(false);

  // Auto-generate ID from label if not manually edited and label is not default
  useEffect(() => {
    if (!idManuallyEdited && field.label && field.label !== 'New Field') {
      const autoId = generateFieldId(field.label);
      if (autoId !== field.id && !field.id.startsWith('field_')) {
        onUpdate({ ...field, id: autoId });
      }
    }
  }, [field.label, idManuallyEdited]);

  return (
    <div className="space-y-3">
      {/* Row 1: Label and Type */}
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label className="text-xs">Label *</Label>
          <Input
            value={field.label}
            onChange={(e) => onUpdate({ ...field, label: e.target.value })}
            placeholder="Field Label"
            className="bg-white"
          />
        </div>
        <div>
          <Label className="text-xs">Type</Label>
          <Select
            value={field.type}
            onValueChange={(value) => onUpdate({ ...field, type: value as FieldType })}
          >
            <SelectTrigger className="bg-white">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {FIELD_TYPES.map((type) => (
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
          <Label className="text-xs">Field ID</Label>
          <Input
            value={field.id}
            onChange={(e) => {
              setIdManuallyEdited(true);
              onUpdate({ ...field, id: e.target.value });
            }}
            placeholder="field_id"
            className="bg-white font-mono text-sm"
          />
        </div>
        <div>
          <Label className="text-xs">Placeholder</Label>
          <Input
            value={field.placeholder || ''}
            onChange={(e) => onUpdate({ ...field, placeholder: e.target.value })}
            placeholder="Optional placeholder"
            className="bg-white"
          />
        </div>
      </div>

      {/* Row 3: Help Text */}
      <div>
        <Label className="text-xs">Help Text</Label>
        <Input
          value={field.helpText || ''}
          onChange={(e) => onUpdate({ ...field, helpText: e.target.value })}
          placeholder="Optional help text"
          className="bg-white"
        />
      </div>
    </div>
  );
}
