// Field Renderer Component
// Renders individual form fields with auto-calculation support

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import type { FormField, EvaluationContext } from '@/lib/forms/types';
import { computeCalculatedField, type CalculatedValue } from '@/lib/forms/calculatedField';
import { isCheckboxGroup } from '@/lib/forms/fieldUtils';
import { UnitConverter } from './UnitConverter';
import { FileUploadField } from './FileUploadField';
import { GroupField } from './GroupField';
import type { ToggleState } from '@/lib/forms/groupToggles';
import { cn } from '@/lib/utils';
import { DateField } from '@/components/ui/DateField';
import { FieldError } from './FieldError';
import { FieldNotices, noticesIdOf } from './FieldNotices';
import type { RuleAction, RuleResult } from '@/lib/forms/ruleTypes';
import { fieldHelp, fieldLabel, fieldsetClass, fieldStack, monoInput, requiredMark } from './fieldStyles';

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
  // Cross-field rule messages for this field (rows included, for a group).
  notices?: readonly RuleResult[];
  onRuleAction?: (action: RuleAction) => void;
}

const NO_NOTICES: readonly RuleResult[] = [];

export function FieldRenderer({
  field,
  value,
  onChange,
  error,
  rowErrors,
  toggleState,
  onToggleStateChange,
  context,
  notices = NO_NOTICES,
  onRuleAction,
}: FieldRendererProps) {
  const [calculatedValue, setCalculatedValue] = useState<CalculatedValue | null>(null);

  // Auto-calculation
  useEffect(() => {
    if (field.calculate) {
      const result = computeCalculatedField(field, context);

      if (result !== null) {
        setCalculatedValue(result);
        onChange(result);
      }
    }
  }, [field.calculate, context.formData]);

  const noticesId = noticesIdOf(field.id);
  const describedBy = notices.length > 0 ? noticesId : undefined;
  const invalid = !!error || notices.some((notice) => notice.severity !== 'warning');
  const fieldNotices = <FieldNotices id={noticesId} results={notices} onAction={onRuleAction} />;

  // A group renders its own fieldset, legend and rows.
  if (field.type === 'group') {
    return (
      <div className={fieldStack}>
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
      {fieldNotices}
      </div>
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
      {field.validation?.required && <span className={requiredMark}>*</span>}
    </>
  );

  return (
    <div className={fieldStack}>
      {isGroup ? (
        <fieldset className={fieldsetClass} aria-describedby={describedBy}>
          <legend className={cn('mb-0 p-0', fieldLabel)}>
            {labelContent}
          </legend>

          {field.helpText && (
            <p className={fieldHelp}>{field.helpText}</p>
          )}

          {renderField()}
        </fieldset>
      ) : (
        <>
          <Label htmlFor={field.id} className={cn('gap-0', fieldLabel)}>{labelContent}</Label>

          {field.helpText && (
            <p className={fieldHelp}>{field.helpText}</p>
          )}

          {renderField()}
        </>
      )}

      {error && <FieldError>{error}</FieldError>}
      {fieldNotices}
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
            className={cn(isCalculated && 'bg-muted')}
            aria-invalid={invalid}
            aria-describedby={describedBy}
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
            className={cn(monoInput, isCalculated && 'bg-muted')}
            min={field.validation?.min}
            max={field.validation?.max}
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        );

      case 'date':
        return (
          <DateField
            id={field.id}
            value={displayValue ? String(displayValue) : ''}
            onChange={onChange}
            disabled={isCalculated}
            className={cn(isCalculated && 'bg-muted')}
            aria-invalid={invalid}
            aria-describedby={describedBy}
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
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        );

      case 'select':
        return (
          <Select value={displayValue || ''} onValueChange={onChange} disabled={isCalculated}>
            <SelectTrigger id={field.id} aria-invalid={invalid} aria-describedby={describedBy}>
              <SelectValue placeholder={field.placeholder || 'Choose...'} />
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
              <div key={option.value} className="flex items-center gap-2">
                <RadioGroupItem value={option.value} id={`${field.id}-${option.value}`} />
                <Label htmlFor={`${field.id}-${option.value}`} className="font-normal">{option.label}</Label>
              </div>
            ))}
          </RadioGroup>
        );

      case 'checkbox':
        if (field.options && field.options.length > 0) {
          // Multiple checkboxes
          const selectedValues = Array.isArray(displayValue) ? displayValue : [];
          
          return (
            <div className="flex flex-col gap-3">
              {field.options.map((option) => (
                <div key={option.value} className="flex items-center gap-2">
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
                  <Label htmlFor={`${field.id}-${option.value}`} className="font-normal">{option.label}</Label>
                </div>
              ))}
            </div>
          );
        } else {
          // Single checkbox
          return (
            <div className="flex items-center gap-2">
              <Checkbox
                id={field.id}
                checked={!!displayValue}
                onCheckedChange={onChange}
                aria-describedby={describedBy}
                disabled={isCalculated}
              />
              <Label htmlFor={field.id} className="font-normal">{field.label}</Label>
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
            invalid={invalid}
            describedBy={describedBy}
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
          <div className="text-sm font-semibold text-destructive">
            Unsupported field type: {field.type}
          </div>
        );
    }
  }
}
