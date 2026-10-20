// Field Editor Component
// Edit a single form field - all properties visible

import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { FormField, FormStep } from '@/lib/forms/types';
import { FieldEditorBasic } from './FieldEditorBasic';
import { FieldEditorValidation } from './FieldEditorValidation';
import { FieldEditorOptions } from './FieldEditorOptions';
import { ConditionalLogicEditor } from './ConditionalLogicEditor';
import { GroupEditor } from './GroupEditor';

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
  // A child of a group: it cannot itself be a group.
  nested?: boolean;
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
}: FieldEditorProps) {
  return (
    <Card className="bg-white border-2">
      <CardContent className="p-4">
        {/* Header with actions */}
        <div className="flex items-center justify-between mb-4">
          <div className="text-sm font-semibold text-gray-700">
            Field {fieldNumber}
          </div>
          <div className="flex gap-1">
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveUp}
              disabled={fieldNumber === 1}
              title="Move up"
            >
              ↑
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onMoveDown}
              disabled={fieldNumber === totalFields}
              title="Move down"
            >
              ↓
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={onDelete}
              className="text-red-600 hover:text-red-700"
              title="Delete field"
            >
              Delete
            </Button>
          </div>
        </div>

        {/* Basic Properties */}
        <FieldEditorBasic field={field} takenIds={takenIds} onUpdate={onUpdate} allowGroup={!nested} />

        {field.type === 'group' && !nested && (
          <div className="mt-4 pt-4 border-t">
            <GroupEditor field={field} allSteps={allSteps} currentStepId={currentStepId} onUpdate={onUpdate} />
          </div>
        )}

        {/* Validation */}
        <div className="mt-4 pt-4 border-t">
          <FieldEditorValidation field={field} onUpdate={onUpdate} />
        </div>

        {/* Options/Units */}
        <div className="mt-4 pt-4 border-t">
          <FieldEditorOptions field={field} onUpdate={onUpdate} />
        </div>

        {/* Conditional Logic */}
        <div className="mt-4 pt-4 border-t">
          <ConditionalLogicEditor
            conditions={field.showIf}
            allSteps={allSteps}
            currentStepId={currentStepId}
            onUpdate={(conditions) => onUpdate({ ...field, showIf: conditions })}
          />
        </div>
      </CardContent>
    </Card>
  );
}
