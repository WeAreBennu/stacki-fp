// A step's visible fields, filtered by conditional visibility. "stack" is one
// column; "columns" is the build sheet's two-column grid from the Figma
// layout, where repeating groups span the full width.

import { shouldShowField } from '@/lib/forms/conditionalLogic';
import { rowErrorsFor } from '@/lib/forms/groupRows';
import { toggleKeyOf } from '@/lib/forms/groupToggles';
import type { EvaluationContext, FormField, FormStep } from '@/lib/forms/types';
import { fieldNotices } from '@/lib/forms/ruleNotices';
import { linkField, linkSection, linkState } from '@/lib/forms/linkedFields';
import type { RuleAction, RuleResult } from '@/lib/forms/ruleTypes';
import { FieldRenderer } from './FieldRenderer';
import { isUnsure, unsureKeyOf } from '@/lib/forms/unsure';

export type StepFieldsLayout = 'stack' | 'columns';

interface StepFieldsProps {
  step: FormStep;
  stepData: Record<string, any>;
  errors: Record<string, string>;
  onFieldChange: (fieldId: string, value: any) => void;
  context: EvaluationContext;
  layout: StepFieldsLayout;
  // The step's cross-field rule results, and what their action buttons do.
  ruleResults?: readonly RuleResult[];
  onRuleAction?: (action: RuleAction) => void;
  uploadsDisabled?: boolean;
  uploadsDisabledReason?: string;
  // Keeps input ids unique when one page shows the same field more than once.
  idPrefix?: string;
}

const NO_RESULTS: readonly RuleResult[] = [];

const LAYOUT_CLASSES: Record<StepFieldsLayout, string> = {
  stack: 'flex flex-col gap-6',
  columns: 'grid grid-cols-1 gap-x-8 gap-y-6 md:grid-cols-2',
};

const FULL_WIDTH_TYPES: ReadonlySet<FormField['type']> = new Set(['group']);

const cellClass = (field: FormField): string | undefined =>
  FULL_WIDTH_TYPES.has(field.type) ? 'min-w-0 md:col-span-2' : 'min-w-0';

export function StepFields({
  step,
  stepData,
  errors,
  onFieldChange,
  context,
  layout,
  ruleResults = NO_RESULTS,
  onRuleAction,
  uploadsDisabled,
  uploadsDisabledReason,
  idPrefix,
}: StepFieldsProps) {
  const rendered = (field: FormField) => (idPrefix ? { ...field, id: `${idPrefix}-${field.id}` } : field);
  const visibleFields = step.fields.filter(field => shouldShowField(field, context));
  // A link into a fixed section gets an "Open" button that goes there.
  const openSource = (field: FormField) => {
    const section = linkSection(field);
    if (!section || !onRuleAction) return undefined;
    return () => onRuleAction({ kind: 'goTo', section, field: linkField(field), label: '' });
  };

  return (
    <div className={LAYOUT_CLASSES[layout]}>
      {visibleFields.map(field => (
        <div key={field.id} data-field-id={field.id} className={cellClass(field)}>
          <FieldRenderer
            field={rendered(field)}
            value={stepData[field.id]}
            onChange={value => onFieldChange(field.id, value)}
            error={errors[field.id]}
            rowErrors={rowErrorsFor(errors, field.id)}
            toggleState={stepData[toggleKeyOf(field.id)]}
            onToggleStateChange={(state) => onFieldChange(toggleKeyOf(field.id), state)}
            context={context}
            notices={fieldNotices(ruleResults, field.id)}
            onRuleAction={onRuleAction}
            link={linkState(field, stepData[field.id], context)}
            onOpenLinkSource={openSource(field)}
            unsure={isUnsure(field, stepData)}
            onUnsureChange={(unsure) => onFieldChange(unsureKeyOf(field.id), unsure)}
            uploadsDisabled={uploadsDisabled}
            uploadsDisabledReason={uploadsDisabledReason}
          />
        </div>
      ))}
    </div>
  );
}
