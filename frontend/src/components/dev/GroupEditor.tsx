// Builder for a repeatable group: row limits, the child fields (each edited
// with the normal field editor, without nesting), the row toggles and the
// row validation rules.

import { Button } from '@/components/ui/button';
import { eyebrow } from '@/components/ui/traveler';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { FormField, FormStep } from '@/lib/forms/types';
import { generateFieldId, uniqueFieldId } from '@/lib/forms/fieldUtils';
import { DEFAULT_MAX_ROWS } from '@/lib/forms/groupValidation';
import { FieldEditor } from './FieldEditor';
import { GroupToggleEditor } from './GroupToggleEditor';
import { GroupRulesEditor } from './GroupRulesEditor';

interface GroupEditorProps {
  field: FormField;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (field: FormField) => void;
}

const numberOrUndefined = (raw: string) => (raw === '' ? undefined : Number(raw));

export function GroupEditor({ field, allSteps, currentStepId, onUpdate }: GroupEditorProps) {
  const children = field.children ?? [];
  const childIds = children.map((child) => child.id);
  const setChildren = (next: FormField[]) => onUpdate({ ...field, children: next });

  const addChild = () => {
    const id = uniqueFieldId(generateFieldId('New child field'), childIds);
    setChildren([...children, { id, idAuto: true, type: 'text', label: 'New child field' }]);
  };

  // The editor disables Move up on the first child and Move down on the last.
  const moveChild = (index: number, to: number) => {
    const next = [...children];
    [next[index], next[to]] = [next[to], next[index]];
    setChildren(next);
  };

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <div>
          <Label htmlFor={`${field.id}-min-rows`} className="text-xs">Minimum rows</Label>
          <Input
            id={`${field.id}-min-rows`}
            type="number"
            min={0}
            value={field.minRows ?? ''}
            onChange={(e) => onUpdate({ ...field, minRows: numberOrUndefined(e.target.value) })}
            className="bg-card"
          />
        </div>
        <div>
          <Label htmlFor={`${field.id}-max-rows`} className="text-xs">Maximum rows</Label>
          <Input
            id={`${field.id}-max-rows`}
            type="number"
            min={1}
            max={DEFAULT_MAX_ROWS}
            value={field.maxRows ?? ''}
            onChange={(e) => onUpdate({ ...field, maxRows: numberOrUndefined(e.target.value) })}
            aria-describedby={`${field.id}-max-rows-hint`}
            className="bg-card"
          />
          <p id={`${field.id}-max-rows-hint`} className="text-xs text-muted-foreground mt-1">
            Up to {DEFAULT_MAX_ROWS} rows
          </p>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <span className={eyebrow}>Child fields</span>
          <Button type="button" size="sm" variant="outline" onClick={addChild}>
            Add child field
          </Button>
        </div>
        {children.map((child, index) => (
          <FieldEditor
            key={index}
            nested
            field={child}
            fieldNumber={index + 1}
            totalFields={children.length}
            allSteps={allSteps}
            takenIds={childIds.filter((id) => id !== child.id)}
            currentStepId={currentStepId}
            onUpdate={(next) => setChildren(children.map((c, i) => (i === index ? next : c)))}
            onDelete={() => setChildren(children.filter((_, i) => i !== index))}
            onMoveUp={() => moveChild(index, index - 1)}
            onMoveDown={() => moveChild(index, index + 1)}
          />
        ))}
      </div>

      <GroupToggleEditor field={field} onUpdate={onUpdate} />

      <GroupRulesEditor
        field={field}
        stepFields={allSteps.find((step) => step.id === currentStepId)?.fields ?? []}
        onUpdate={onUpdate}
      />
    </div>
  );
}
