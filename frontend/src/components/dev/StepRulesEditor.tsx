// The cross-field rules of one step, as the builder shows them: each rule as a
// sentence, with its severity (block submit, submit for QP review or warn
// only) and message editable,
// and a delete button. Rules are added in code or, later, the rule editor (#40).
import { Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { eyebrow } from '@/components/ui/traveler';
import { describeRule } from '@/lib/forms/ruleSummary';
import type { FieldRule, RuleSeverity } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';
import { LabeledSelect } from './LabeledSelect';

const SEVERITY_OPTIONS = [
  { value: 'error', label: 'Block submit' },
  { value: 'review', label: 'Submit for QP review' },
  { value: 'warning', label: 'Warn only' },
];

interface StepRulesEditorProps {
  step: FormStep;
  onUpdate: (rules: FieldRule[]) => void;
}

export function StepRulesEditor({ step, onUpdate }: StepRulesEditorProps) {
  const rules = step.rules ?? [];
  if (rules.length === 0) return null;
  const change = (index: number, patch: Partial<FieldRule>) =>
    onUpdate(rules.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)));
  const remove = (index: number) => onUpdate(rules.filter((_, i) => i !== index));

  return (
    <section aria-labelledby={`step-${step.id}-rules`} className="space-y-3 border-t border-border pt-4">
      <h3 id={`step-${step.id}-rules`} className={eyebrow}>Rules</h3>
      <ul className="space-y-3">
        {rules.map((rule, index) => {
          const base = `step-${step.id}-rule-${rule.id}`;
          return (
            <li key={rule.id} className="space-y-2 rounded-md border border-border p-3">
              <p className="text-sm">{describeRule(rule, step)}</p>
              <div className="grid gap-3 sm:grid-cols-[12rem_1fr_auto] sm:items-end">
                <LabeledSelect
                  id={`${base}-severity`}
                  label="When it fails"
                  value={rule.severity}
                  options={SEVERITY_OPTIONS}
                  onChange={(value) => change(index, { severity: value as RuleSeverity })}
                />
                <div>
                  <Label htmlFor={`${base}-message`} className="text-xs">Message</Label>
                  <Textarea
                    id={`${base}-message`}
                    value={rule.message}
                    rows={2}
                    onChange={(e) => change(index, { message: e.target.value })}
                  />
                </div>
                <Button type="button" variant="outline" size="icon" onClick={() => remove(index)} aria-label={`Delete rule ${rule.id}`}>
                  <Trash2 className="size-4" aria-hidden="true" />
                </Button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
