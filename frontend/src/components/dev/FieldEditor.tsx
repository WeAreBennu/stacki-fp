// Field Editor Component
// Edit a single form field with all properties

import { useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import type { FormField, FormStep, FieldType } from '@/lib/forms/types';

interface FieldEditorProps {
  field: FormField;
  fieldNumber: number;
  totalFields: number;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (field: FormField) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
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

export function FieldEditor({
  field,
  fieldNumber,
  totalFields,
  allSteps,
  currentStepId,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
}: FieldEditorProps) {
  const [expanded, setExpanded] = useState(false);

  const needsOptions = ['select', 'radio', 'checkbox'].includes(field.type);
  const needsUnits = field.type === 'unit';

  return (
    <Card className="bg-gray-50">
      <CardContent className="p-4">
        <div className="flex items-center gap-4">
          {/* Expand/Collapse */}
          <button
            onClick={() => setExpanded(!expanded)}
            className="text-gray-500 hover:text-gray-700"
          >
            {expanded ? '▼' : '▶'}
          </button>

          {/* Field Summary */}
          <div className="flex-1 grid grid-cols-3 gap-4">
            <Input
              value={field.label}
              onChange={(e) => onUpdate({ ...field, label: e.target.value })}
              placeholder="Field Label"
              className="bg-white"
            />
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
            <Input
              value={field.id}
              onChange={(e) => onUpdate({ ...field, id: e.target.value })}
              placeholder="field_id"
              className="bg-white font-mono text-sm"
            />
          </div>

          {/* Actions */}
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveUp}
              disabled={fieldNumber === 1}
            >
              ↑
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveDown}
              disabled={fieldNumber === totalFields}
            >
              ↓
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onDelete}
              className="text-red-600 hover:text-red-700"
            >
              ×
            </Button>
          </div>
        </div>

        {/* Expanded Details */}
        {expanded && (
          <div className="mt-4 space-y-4 pl-8">
            {/* Help Text */}
            <div>
              <Label htmlFor={`${field.id}-help`}>Help Text</Label>
              <Input
                id={`${field.id}-help`}
                value={field.helpText || ''}
                onChange={(e) => onUpdate({ ...field, helpText: e.target.value })}
                placeholder="Optional help text"
                className="bg-white"
              />
            </div>

            {/* Placeholder */}
            <div>
              <Label htmlFor={`${field.id}-placeholder`}>Placeholder</Label>
              <Input
                id={`${field.id}-placeholder`}
                value={field.placeholder || ''}
                onChange={(e) => onUpdate({ ...field, placeholder: e.target.value })}
                placeholder="Optional placeholder"
                className="bg-white"
              />
            </div>

            {/* Validation */}
            <div className="space-y-2">
              <Label>Validation</Label>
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
                <Label htmlFor={`${field.id}-required`}>Required</Label>
              </div>

              {field.type === 'number' && (
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <Label htmlFor={`${field.id}-min`}>Min</Label>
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
                    />
                  </div>
                  <div>
                    <Label htmlFor={`${field.id}-max`}>Max</Label>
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
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Options (for select, radio, checkbox) */}
            {needsOptions && (
              <div>
                <Label>Options (one per line, format: value|label)</Label>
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
                  className="w-full p-2 border rounded bg-white font-mono text-sm"
                  placeholder="option1|Option 1&#10;option2|Option 2"
                />
              </div>
            )}

            {/* Units (for unit type) */}
            {needsUnits && (
              <div>
                <Label>Units (one per line, format: value|label|conversionFactor)</Label>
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
                  className="w-full p-2 border rounded bg-white font-mono text-sm"
                  placeholder="mm|Millimeters|1&#10;cm|Centimeters|10"
                />
              </div>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
