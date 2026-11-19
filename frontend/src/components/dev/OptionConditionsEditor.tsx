// Builder: per-option conditions (#117). Each option of a select, radio or
// checkbox field can be offered only while a condition holds; otherwise it is
// hidden or shown greyed out with a reason.
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { eyebrow } from '@/components/ui/traveler';
import type { FormField, FormStep, SelectOption, ShowIfCondition } from '@/lib/forms/types';
import { ConditionalLogicEditor } from './ConditionalLogicEditor';
import { LabeledSelect } from './LabeledSelect';

interface OptionConditionsEditorProps {
  field: FormField;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (field: FormField) => void;
}

const DISPLAY_CHOICES = [
  { value: 'hide', label: 'Hide it' },
  { value: 'disable', label: 'Show it greyed out' },
];

// Drops empty settings so a saved option carries only what was set.
function tidy(option: SelectOption): SelectOption {
  const { showIf, whenUnavailable, unavailableMessage, ...rest } = option;
  if (!showIf) return rest;
  return {
    ...rest,
    showIf,
    ...(whenUnavailable === 'disable' ? { whenUnavailable } : {}),
    ...(unavailableMessage ? { unavailableMessage } : {}),
  };
}

export function OptionConditionsEditor({ field, allSteps, currentStepId, onUpdate }: OptionConditionsEditorProps) {
  const options = field.options ?? [];
  if (options.length === 0) return null;

  const update = (index: number, change: Partial<SelectOption>) =>
    onUpdate({ ...field, options: options.map((o, i) => (i === index ? tidy({ ...o, ...change }) : o)) });

  return (
    <div className="space-y-2">
      <p className={eyebrow}>Option conditions</p>
      {options.map((option, index) => {
        const name = option.label || `Option ${index + 1}`;
        const idBase = `${field.id}-option-${index}`;
        return (
          <details key={index} className="rounded-md border border-border p-2" open={!!option.showIf}>
            <summary className="cursor-pointer text-sm">
              {name}: {option.showIf ? 'conditional' : 'always offered'}
            </summary>
            <div className="mt-2 space-y-3">
              <ConditionalLogicEditor
                conditions={option.showIf}
                allSteps={allSteps}
                currentStepId={currentStepId}
                heading={`Offer "${name}" if`}
                emptyText="Always offered. Add a rule to offer this option only when another answer matches."
                onUpdate={(showIf: ShowIfCondition | undefined) => update(index, { showIf })}
              />
              {option.showIf && (
                <>
                  <LabeledSelect
                    id={`${idBase}-display`}
                    label="When not offered"
                    value={option.whenUnavailable ?? 'hide'}
                    options={DISPLAY_CHOICES}
                    onChange={(value) => update(index, { whenUnavailable: value as SelectOption['whenUnavailable'] })}
                  />
                  <div>
                    <Label htmlFor={`${idBase}-reason`} className="text-xs">Reason shown to the client</Label>
                    <Input
                      id={`${idBase}-reason`}
                      value={option.unavailableMessage ?? ''}
                      placeholder="It is not available with your other answers."
                      onChange={(e) => update(index, { unavailableMessage: e.target.value })}
                      className="bg-card text-xs"
                    />
                  </div>
                </>
              )}
            </div>
          </details>
        );
      })}
    </div>
  );
}
