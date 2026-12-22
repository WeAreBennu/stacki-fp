// Field Renderer Component
// Renders individual form fields with auto-calculation support

import { useEffect, useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Checkbox } from '@/components/ui/checkbox';
import type { FormField, EvaluationContext } from '@/lib/forms/types';
import { computeCalculatedField, sameCalculatedValue, type CalculatedValue } from '@/lib/forms/calculatedField';
import { isCheckboxGroup } from '@/lib/forms/fieldUtils';
import { defaultUnitFor } from '@/lib/flows/defaultUnit';
import { UnitConverter } from './UnitConverter';
import { Pin1OrientationField } from './Pin1OrientationField';
import { FileUploadField } from './FileUploadField';
import { GroupField } from './GroupField';
import type { ToggleState } from '@/lib/forms/groupToggles';
import { cn } from '@/lib/utils';
import { DateField } from '@/components/ui/DateField';
import { FieldError } from './FieldError';
import { FieldNotices, noticesIdOf } from './FieldNotices';
import type { RuleAction, RuleResult } from '@/lib/forms/ruleTypes';
import { LinkNote } from './LinkNote';
import { HelpDisclosure } from './HelpDisclosure';
import { InfoBlock } from './InfoBlock';
import { UnsureChoice } from './UnsureChoice';
import { OptionInputs, type OptionKind } from './OptionInputs';
import { OptionsNotice } from './OptionsNotice';
import { useOptionChoices } from './useOptionChoices';
import type { LinkState } from '@/lib/forms/linkedFields';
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
  // Linked field (#120): its state, and how to confirm or open the source.
  link?: LinkState;
  onOpenLinkSource?: () => void;
  // "I'm not sure" (#122): the choice, and how to change it (fields with allowUnsure).
  unsure?: boolean;
  onUnsureChange?: (unsure: boolean) => void;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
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
  link,
  onOpenLinkSource,
  unsure = false,
  onUnsureChange,
  uploadsDisabled,
  uploadsDisabledReason,
}: FieldRendererProps) {
  const [calculatedValue, setCalculatedValue] = useState<CalculatedValue | null>(null);

  // Auto-calculation
  useEffect(() => {
    if (field.calculate) {
      const result = computeCalculatedField(field, context);

      if (result !== null) {
        setCalculatedValue(result);
        // Write only a changed result. Writing on every render loops when a
        // page has two calculated fields: each write starts from the same
        // answers and undoes the other, which renders again.
        if (!sameCalculatedValue(value, result)) onChange(result);
      }
    }
  }, [field.calculate, context.formData]);

  const noticesId = noticesIdOf(field.id);
  const linkId = `${field.id}-link`;
  const activeLink = link && link.kind !== 'none' && field.linkedTo ? link : undefined;
  const isLinked = activeLink?.kind === 'linked';
  // An unsure answer (#122) leaves the input disabled until it is unchecked.
  const readOnly = !!field.calculate || isLinked || unsure;
  const choices = useOptionChoices(field, value, context, onChange, readOnly);
  const optionsNoticeId = `${field.id}-options`;
  const describedBy = [
    notices.length > 0 ? noticesId : '',
    activeLink ? linkId : '',
    choices.cleared ? optionsNoticeId : '',
  ].filter(Boolean).join(' ') || undefined;
  const invalid = !!error || notices.some((notice) => notice.severity !== 'warning');
  const showInvalid = invalid && !unsure;
  const wrapperProps = {
    className: cn(fieldStack, showInvalid && 'rounded-md border border-destructive/40 bg-destructive/5 p-3'),
    'data-invalid': showInvalid ? 'true' : undefined,
  };
  const fieldNotices = <FieldNotices id={noticesId} results={notices} onAction={onRuleAction} />;

  // A group renders its own fieldset, legend and rows.
  if (field.type === 'group') {
    return (
      <div {...wrapperProps}>
      <GroupField
        field={field}
        value={value}
        onChange={onChange}
        toggleState={toggleState}
        onToggleStateChange={onToggleStateChange}
        error={error}
        rowErrors={rowErrors}
        context={context}
        uploadsDisabled={uploadsDisabled}
        uploadsDisabledReason={uploadsDisabledReason}
      />
      {fieldNotices}
      </div>
    );
  }

  // An info block holds no answer: just its title and content (#122).
  if (field.type === 'info') return <InfoBlock field={field} />;

  // A linked field shows its source value and is read-only, like a calculated one.
  const displayValue = isLinked ? activeLink.value : field.calculate ? calculatedValue : value;

  // radio, multi-option checkbox and Pin 1 fields render several inputs for one
  // logical question - a top-level <label htmlFor> pointing at field.id
  // doesn't associate with anything (no single element has that id), which
  // is invisible to screen readers. A fieldset/legend groups them properly.
  const isGroup = field.type === 'radio' || field.type === 'pin1_orientation' || isCheckboxGroup(field);

  const helpLines = (
    <>
      {field.helpText && <p className={fieldHelp}>{field.helpText}</p>}
      {field.help && <HelpDisclosure id={field.id} label={field.label} help={field.help} />}
    </>
  );

  const labelContent = (
    <>
      {field.label}
      {field.validation?.required && <span className={requiredMark}>*</span>}
    </>
  );

  return (
    <div {...wrapperProps}>
      {isGroup ? (
        <fieldset className={fieldsetClass} aria-describedby={describedBy}>
          <legend className={cn('mb-0 p-0', fieldLabel)}>
            {labelContent}
          </legend>

          {helpLines}

          {renderField()}
        </fieldset>
      ) : (
        <>
          <Label htmlFor={field.id} className={cn('gap-0', fieldLabel)}>{labelContent}</Label>

          {helpLines}

          {renderField()}
        </>
      )}

      {error && !unsure && <FieldError>{error}</FieldError>}
      {field.allowUnsure && onUnsureChange && (
        <UnsureChoice fieldId={field.id} checked={unsure} onChange={onUnsureChange} />
      )}
      {choices.conditional && <OptionsNotice id={optionsNoticeId} text={choices.notice} cleared={choices.cleared} />}
      {activeLink && (
        <LinkNote
          id={linkId}
          source={field.linkedTo!.source}
          state={activeLink}
          onConfirm={() => onChange(activeLink.value)}
          onOpenSource={onOpenLinkSource}
        />
      )}
      {fieldNotices}
    </div>
  );

  function optionInputs(kind: OptionKind) {
    return (
      <OptionInputs
        kind={kind}
        field={field}
        shown={choices.shown}
        value={displayValue}
        onChange={onChange}
        readOnly={readOnly}
        invalid={invalid}
        describedBy={describedBy}
      />
    );
  }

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
            disabled={readOnly}
            className={cn(readOnly && 'bg-muted')}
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
            disabled={readOnly}
            className={cn(monoInput, readOnly && 'bg-muted')}
            min={field.validation?.min}
            max={field.validation?.max}
            step={field.validation?.integer ? 1 : 'any'}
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
            disabled={readOnly}
            className={cn(readOnly && 'bg-muted')}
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
            disabled={readOnly}
            aria-invalid={invalid}
            aria-describedby={describedBy}
          />
        );

      case 'select':
      case 'radio':
        return optionInputs(field.type);

      case 'checkbox':
        if (field.options && field.options.length > 0) {
          return optionInputs('checkboxes');
        } else {
          // Single checkbox
          return (
            <div className="flex items-center gap-2">
              <Checkbox
                id={field.id}
                checked={!!displayValue}
                onCheckedChange={onChange}
                aria-invalid={invalid || undefined}
                aria-describedby={describedBy}
                disabled={readOnly}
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
            defaultUnit={readOnly ? undefined : defaultUnitFor(field, context.scope?.start)}
            error={error}
            invalid={invalid}
            describedBy={describedBy}
            disabled={readOnly}
          />
        );

      case 'file':
        return (
          <FileUploadField
            field={field}
            value={displayValue}
            onChange={onChange}
            formId={context.formId}
            invalid={invalid}
            disabled={readOnly || uploadsDisabled}
            disabledReason={uploadsDisabled ? uploadsDisabledReason : undefined}
          />
        );

      case 'pin1_orientation':
        return (
          <Pin1OrientationField
            id={field.id}
            value={displayValue}
            onChange={onChange}
            disabled={readOnly}
            invalid={invalid}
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
