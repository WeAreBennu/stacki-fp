// One validation rule card inside StepRulesEditor.
import { FlaskConical, Pencil, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import type { RuleFieldOption } from '@/lib/forms/ruleFieldCatalog';
import { describeRule } from '@/lib/forms/ruleSummary';
import { isEditableFieldRule } from '@/lib/forms/ruleTest';
import type { FieldRule, RuleSeverity } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';
import { LabeledSelect } from './LabeledSelect';
import { SEVERITY_OPTIONS, sourceRefOf, targetRefOf } from './ruleEditorOptions';
import { RuleFieldsEditor } from './RuleFieldsEditor';
import { RuleOperandTest } from './RuleOperandTest';

interface StepRuleItemProps {
  step: FormStep;
  rule: FieldRule;
  catalog: readonly RuleFieldOption[];
  editing: boolean;
  testing: boolean;
  onToggleEdit: () => void;
  onToggleTest: () => void;
  onChange: (patch: Partial<FieldRule>) => void;
  onDelete: () => void;
}

export function StepRuleItem({
  step,
  rule,
  catalog,
  editing,
  testing,
  onToggleEdit,
  onToggleTest,
  onChange,
  onDelete,
}: StepRuleItemProps) {
  const base = `step-${step.id}-rule-${rule.id}`;
  const editable = isEditableFieldRule(rule);
  const missingMessage = rule.message.trim() === '';

  return (
    <li className="space-y-3 rounded-md border border-border p-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 flex-1 break-words text-sm">{describeRule(rule, step)}</p>
        {editable && (
          <div className="flex flex-wrap gap-1.5">
            <Button type="button" variant="outline" size="sm" onClick={onToggleEdit} aria-expanded={editing}>
              <Pencil className="size-3.5" aria-hidden="true" />
              {editing ? 'Done' : 'Edit'}
            </Button>
            <Button type="button" variant="outline" size="sm" onClick={onToggleTest} aria-expanded={testing}>
              <FlaskConical className="size-3.5" aria-hidden="true" />
              {testing ? 'Hide test' : 'Test'}
            </Button>
          </div>
        )}
      </div>

      {editable && editing && (
        <RuleFieldsEditor idBase={base} step={step} rule={rule} catalog={catalog} onChange={onChange} />
      )}

      <div className="grid min-w-0 gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
        <LabeledSelect
          id={`${base}-severity`}
          label="When it fails"
          value={rule.severity}
          options={SEVERITY_OPTIONS}
          onChange={(value) => onChange({ severity: value as RuleSeverity })}
        />
        <div className="min-w-0">
          <Label htmlFor={`${base}-message`} className="text-xs">Message</Label>
          <Textarea
            id={`${base}-message`}
            value={rule.message}
            rows={2}
            aria-invalid={missingMessage}
            placeholder="Explain what must match and how to fix it"
            onChange={(e) => onChange({ message: e.target.value })}
          />
          {missingMessage && <p className="mt-1 text-xs text-destructive">Enter a message before saving.</p>}
        </div>
        <Button type="button" variant="outline" size="icon" onClick={onDelete} aria-label={`Delete rule ${rule.id}`}>
          <Trash2 className="size-4" aria-hidden="true" />
        </Button>
      </div>

      {editable && testing && (
        <RuleOperandTest
          key={`${sourceRefOf(rule, step.id)}|${targetRefOf(rule)}`}
          idBase={base}
          stepId={step.id}
          rule={rule}
          catalog={catalog}
        />
      )}
    </li>
  );
}
