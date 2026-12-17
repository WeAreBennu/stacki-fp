// Manages cross-field and cross-sheet validation rules for one step.
import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { eyebrow } from '@/components/ui/traveler';
import { buildRuleFieldCatalog } from '@/lib/forms/ruleFieldCatalog';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';
import { createEmptyRule, isAnswerableField } from './ruleEditorOptions';
import { StepRuleItem } from './StepRuleItem';

interface StepRulesEditorProps {
  step: FormStep;
  allSteps?: FormStep[];
  onUpdate: (rules: FieldRule[]) => void;
}

export function StepRulesEditor({ step, allSteps, onUpdate }: StepRulesEditorProps) {
  const rules = step.rules ?? [];
  const [editingId, setEditingId] = useState<string | null>(null);
  const [testingId, setTestingId] = useState<string | null>(null);
  const catalog = useMemo(() => buildRuleFieldCatalog(step, allSteps ?? [step]), [step, allSteps]);
  const canAdd = step.fields.some(isAnswerableField);

  const addRule = () => {
    const next = createEmptyRule(step, catalog);
    onUpdate([...rules, next]);
    setEditingId(next.id);
  };

  const change = (index: number, patch: Partial<FieldRule>) =>
    onUpdate(rules.map((rule, i) => (i === index ? { ...rule, ...patch } : rule)));

  const remove = (index: number, id: string) => {
    onUpdate(rules.filter((_, i) => i !== index));
    if (editingId === id) setEditingId(null);
    if (testingId === id) setTestingId(null);
  };

  return (
    <section aria-labelledby={`step-${step.id}-rules`} className="space-y-3 border-t border-border pt-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={`step-${step.id}-rules`} className={eyebrow}>Rules</h3>
        <Button type="button" variant="outline" size="sm" onClick={addRule} disabled={!canAdd}>
          <Plus className="size-4" aria-hidden="true" />
          Add rule
        </Button>
      </div>

      {rules.length === 0 ? (
        <div className="rounded-lg border border-dashed border-input p-6 text-center text-sm text-muted-foreground">
          {canAdd
            ? 'No validation rules yet. Add a rule to compare fields across steps or sheets.'
            : 'Add an answerable field to this step before creating a validation rule.'}
        </div>
      ) : (
        <ul className="space-y-3">
          {rules.map((rule, index) => (
            <StepRuleItem
              key={rule.id}
              step={step}
              rule={rule}
              catalog={catalog}
              editing={editingId === rule.id}
              testing={testingId === rule.id}
              onToggleEdit={() => setEditingId((current) => (current === rule.id ? null : rule.id))}
              onToggleTest={() => setTestingId((current) => (current === rule.id ? null : rule.id))}
              onChange={(patch) => change(index, patch)}
              onDelete={() => remove(index, rule.id)}
            />
          ))}
        </ul>
      )}
    </section>
  );
}
