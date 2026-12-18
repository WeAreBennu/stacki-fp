// Field Editor Component
// Edit a single form field - all properties visible

import { useState, type ReactNode } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { eyebrow } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';
import type { FormField, FormStep } from '@/lib/forms/types';
import { FieldEditorBasic } from './FieldEditorBasic';
import { FieldEditorValidation } from './FieldEditorValidation';
import { FieldEditorOptions, hasOptionsEditor } from './FieldEditorOptions';
import { FormulaEditor, hasFormulaEditor } from './FormulaEditor';
import { ConditionalLogicEditor } from './ConditionalLogicEditor';
import { OptionConditionsEditor } from './OptionConditionsEditor';
import { GroupEditor } from './GroupEditor';
import { DeleteBlocked, UsedByList } from './UsedByList';
import { SwitchOffToggle, setDisabled } from './SwitchOffToggle';
import { LabeledSelect } from './LabeledSelect';
import type { FieldReference } from '@/lib/forms/fieldReferences';

const NONE: readonly FieldReference[] = [];
import { FieldEditorHelp } from './FieldEditorHelp';
import { InternalToggle } from './InternalToggle';
import { setInternal } from '@/lib/forms/internalFields';

interface FieldEditorProps {
  field: FormField;
  fieldNumber: number;
  totalFields: number;
  allSteps: FormStep[];
  // Ids of every other field in this form, for uniqueness.
  takenIds: string[];
  currentStepId: string;
  onUpdate: (field: FormField) => void;
  onDelete: () => void;
  onMoveUp: () => void;
  onMoveDown: () => void;
  dragHandle?: ReactNode;
  onMoveToStep?: (targetStepId: string) => void;
  // A child of a group: it cannot itself be a group.
  nested?: boolean;
  // What reads this field (#123); deleting it is refused while any do.
  usedBy?: readonly FieldReference[];
}

export function FieldEditor({
  field,
  fieldNumber,
  totalFields,
  allSteps,
  nested = false,
  takenIds,
  currentStepId,
  onUpdate,
  onDelete,
  onMoveUp,
  onMoveDown,
  dragHandle,
  onMoveToStep,
  usedBy = NONE,
}: FieldEditorProps) {
  const [blocked, setBlocked] = useState(false);
  const tryDelete = () => (usedBy.length > 0 ? setBlocked(true) : onDelete());

  return (
    <Card className="bg-card shadow-none">
      <CardContent className="p-4">
        {/* Header with actions */}
        <div className="mb-4 flex items-center gap-2">
          {dragHandle}
          <p className={cn(eyebrow, 'mr-auto')}>Field {fieldNumber}</p>
          <div className="flex gap-1">
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              className="cursor-pointer"
              onClick={onMoveUp}
              disabled={fieldNumber === 1}
              aria-label="Move up"
              title="Move up"
            >
              <ChevronUp className="size-4" aria-hidden="true" />
            </Button>
            <Button
              type="button"
              variant="outline"
              size="icon-xs"
              className="cursor-pointer"
              onClick={onMoveDown}
              disabled={fieldNumber === totalFields}
              aria-label="Move down"
              title="Move down"
            >
              <ChevronDown className="size-4" aria-hidden="true" />
            </Button>
            <Button
              variant="destructive"
              size="xs"
              onClick={tryDelete}
              title="Delete field"
            >
              Delete
            </Button>
          </div>
        </div>

        {blocked && usedBy.length > 0 && <DeleteBlocked what="field" usages={usedBy} />}

        {/* Basic Properties */}
        <FieldEditorBasic field={field} takenIds={takenIds} onUpdate={onUpdate} allowGroup={!nested} />

        <div className="mt-4 border-t border-border pt-4">
          <FieldEditorHelp field={field} nested={nested} onUpdate={onUpdate} />
        </div>

        {/* Top-level fields only: internal, used by, and switching off. */}
        {!nested && (
          <div className="mt-3 space-y-3">
            <InternalToggle
              id={`${field.id}-internal`}
              of="field"
              checked={!!field.internal}
              onChange={(internal) => onUpdate(setInternal(field, internal))}
            />
            <UsedByList id={`${field.id}-used-by`} usages={usedBy} />
            <SwitchOffToggle
              id={`${field.id}-disabled`}
              of="field"
              checked={!!field.disabled}
              onChange={(disabled) => onUpdate(setDisabled(field, disabled))}
            />
          </div>
        )}

        {field.type === 'group' && !nested && (
          <div className="mt-4 border-t border-border pt-4">
            <GroupEditor field={field} allSteps={allSteps} currentStepId={currentStepId} onUpdate={onUpdate} />
          </div>
        )}

        {/* Validation */}
        <div className="mt-4 border-t border-border pt-4">
          <FieldEditorValidation field={field} onUpdate={onUpdate} />
        </div>

        {/* Options/Units, only for types that have them: an empty section would
            leave two rules stacked with nothing between (QA Map: separators). */}
        {hasOptionsEditor(field) && (
          <div className="mt-4 border-t border-border pt-4">
            <FieldEditorOptions field={field} onUpdate={onUpdate} />
            {/* Option conditions are refused on group children (validation.ts). */}
            {!nested && field.type !== 'unit' && (
              <div className="mt-4">
                <OptionConditionsEditor
                  field={field}
                  allSteps={allSteps}
                  currentStepId={currentStepId}
                  onUpdate={onUpdate}
                />
              </div>
            )}
          </div>
        )}

        {hasFormulaEditor(field, nested) && (
          <div className="mt-4 border-t border-border pt-4">
            <FormulaEditor
              field={field}
              allSteps={allSteps}
              currentStepId={currentStepId}
              onUpdate={onUpdate}
            />
          </div>
        )}

        {/* Conditional Logic */}
        <div className="mt-4 border-t border-border pt-4">
          <ConditionalLogicEditor
            conditions={field.showIf}
            allSteps={allSteps}
            currentStepId={currentStepId}
            onUpdate={(conditions) => onUpdate({ ...field, showIf: conditions })}
          />
        </div>

        {!nested && onMoveToStep && allSteps.length > 1 && (
          <div className="mt-4 border-t border-border pt-4">
            <LabeledSelect
              id={`${field.id}-move-step`}
              label="Move to step"
              value={currentStepId}
              options={allSteps.map((step, index) => ({
                value: step.id,
                label: step.title ? `Step ${index + 1}: ${step.title}` : `Step ${index + 1}`,
              }))}
              onChange={(targetStepId) => {
                if (targetStepId !== currentStepId) onMoveToStep(targetStepId);
              }}
            />
          </div>
        )}
      </CardContent>
    </Card>
  );
}
