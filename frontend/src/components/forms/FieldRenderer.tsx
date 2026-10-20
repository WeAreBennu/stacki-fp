// Field Renderer Component
// Renders individual form fields with auto-calculation support

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ConfidentialBadge } from '@/components/confidential/ItarBanner';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { FormField, EvaluationContext } from '@/lib/forms/types';
import { calculateFieldValue } from '@/lib/forms/conditionalLogic';
import { isCheckboxGroup } from '@/lib/forms/fieldUtils';
import { UnitConverter } from './UnitConverter';
import { FileUploadField } from './FileUploadField';
import { GroupField } from './GroupField';
import type { ToggleState } from '@/lib/forms/groupToggles';

interface FieldRendererProps {
  field: FormField;
  value: any;
  onChange: (value: any) => void;
  error?: string;
  // Errors of group rows, keyed "[<row index>].<child id>" (group fields only).
  rowErrors?: Record<string, string>;
  // Group fields only: the recorded row toggle state and how to change it.
  toggleState?: ToggleState;
  onToggleStateChange?: (state: ToggleState) => void;
  context: EvaluationContext;
}

export function FieldRenderer({
  field,
  value,
  onChange,
  error,
  rowErrors,
  toggleState,
  onToggleStateChange,
  context,
}: FieldRendererProps) {
  const [calculatedValue, setCalculatedValue] = useState<number | null>(null);

  // Auto-calculation
  useEffect(() => {
    if (field.calculate) {
      const result = calculateFieldValue(
        field.calculate.formula,
        field.calculate.dependencies,
        context
      );
      
      if (result !== null) {
        setCalculatedValue(result);
        onChange(result);
      }
    }
  }, [field.calculate, context.formData]);

  // A group renders its own fieldset, legend and rows.
  if (field.type === 'group') {
    return (
      <GroupField
        field={field}
        value={value}
        onChange={onChange}
        toggleState={toggleState}
        onToggleStateChange={onToggleStateChange}
        error={error}
        rowErrors={rowErrors}
        context={context}
      />
    );
  }

  const isCalculated = !!field.calculate;
  const displayValue = isCalculated ? calculatedValue : value;

  // radio and multi-option checkbox fields render several inputs for one
  // logical question - a top-level <label htmlFor> pointing at field.id
  // doesn't associate with anything (no single element has that id), which
  // is invisible to screen readers. A fieldset/legend groups them properly.
  const isGroup = field.type === 'radio' || isCheckboxGroup(field);

  const labelContent = (
    <>
      {field.label}
      {field.validation?.required && <span className="text-red-500 ml-1">*</span>}
      {field.confidential && <ConfidentialBadge />}
    </>
  );

  return (
    <div className="space-y-2">
      {isGroup ? (
        <fieldset className="space-y-2">
          <legend className="flex items-center gap-2 text-sm leading-none font-medium">
            {labelContent}
          </legend>

          {field.helpText && (
            <p className="text-sm text-gray-500">{field.helpText}</p>
          )}

          {renderField()}
        </fieldset>
      ) : (
        <>
          <Label htmlFor={field.id}>{labelContent}</Label>

          {field.helpText && (
            <p className="text-sm text-gray-500">{field.helpText}</p>
          )}

          {renderField()}
        </>
      )}

      {error && (
        <p className="text-sm text-red-600">{error}</p>
      )}
    </div>
  );

  function renderField() {
    switch (field.type) {
      case 'text':
      case 'email':
      case 'tel':
        return (
          <Input
            id={field.id}
            type={field.type}
            value={displayValue || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={isCalculated}
            aria-invalid={!!error}
          />
        );

      case 'number':
        return (
          <Input
            id={field.id}
            type="number"
            value={displayValue || ''}
            onChange={(e) => onChange(e.target.value ? Number(e.target.value) : null)}
            placeholder={field.placeholder}
            disabled={isCalculated}
            min={field.validation?.min}
            max={field.validation?.max}
            aria-invalid={!!error}
          />
        );

      case 'date':
        return (
          <Input
            id={field.id}
            type="date"
            value={displayValue || ''}
            onChange={(e) => onChange(e.target.value)}
            disabled={isCalculated}
            aria-invalid={!!error}
          />
        );

      case 'textarea':
        return (
          <Textarea
            id={field.id}
            value={displayValue || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder={field.placeholder}
            disabled={isCalculated}
            aria-invalid={!!error}
          />
        );

      case 'select':
        return (
          <Select value={displayValue || ''} onValueChange={onChange} disabled={isCalculated}>
            <SelectTrigger id={field.id} aria-invalid={!!error}>
              <SelectValue placeholder={field.placeholder || 'Select an option'} />
            </SelectTrigger>
            <SelectContent>
              {field.options?.map((option) => (
                <SelectItem key={option.value} value={option.value}>
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        );

      case 'radio':
        return (
          <RadioGroup value={displayValue || ''} onValueChange={onChange} disabled={isCalculated}>
            {field.options?.map((option) => (
              <div key={option.value} className="flex items-center space-x-2">
                <RadioGroupItem value={option.value} id={`${field.id}-${option.value}`} />
                <Label htmlFor={`${field.id}-${option.value}`}>{option.label}</Label>
              </div>
            ))}
          </RadioGroup>
        );

      case 'checkbox':
        if (field.options && field.options.length > 0) {
          // Multiple checkboxes
          const selectedValues = Array.isArray(displayValue) ? displayValue : [];
          
          return (
            <div className="space-y-2">
              {field.options.map((option) => (
                <div key={option.value} className="flex items-center space-x-2">
                  <Checkbox
                    id={`${field.id}-${option.value}`}
                    checked={selectedValues.includes(option.value)}
                    onCheckedChange={(checked) => {
                      if (checked) {
                        onChange([...selectedValues, option.value]);
                      } else {
                        onChange(selectedValues.filter((v: string) => v !== option.value));
                      }
                    }}
                    disabled={isCalculated}
                  />
                  <Label htmlFor={`${field.id}-${option.value}`}>{option.label}</Label>
                </div>
              ))}
            </div>
          );
        } else {
          // Single checkbox
          return (
            <div className="flex items-center space-x-2">
              <Checkbox
                id={field.id}
                checked={!!displayValue}
                onCheckedChange={onChange}
                disabled={isCalculated}
              />
              <Label htmlFor={field.id}>{field.label}</Label>
            </div>
          );
        }

      case 'unit':
        return (
          <UnitConverter
            field={field}
            value={displayValue}
            onChange={onChange}
            error={error}
            disabled={isCalculated}
          />
        );

      case 'file':
        return (
          <FileUploadField
            field={field}
            value={displayValue}
            onChange={onChange}
            formId={context.formId}
            disabled={isCalculated}
          />
        );

      default:
        return (
          <div className="text-red-500">
            Unsupported field type: {field.type}
          </div>
        );
    }
  }
}
