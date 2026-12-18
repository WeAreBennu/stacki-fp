// Visual selectors for a plain field-to-field validation rule.
import { findRuleField, type RuleFieldOption } from '@/lib/forms/ruleFieldCatalog';
import type { FieldRule, RuleOperator } from '@/lib/forms/ruleTypes';
import type { FormStep } from '@/lib/forms/types';
import { LabeledSelect } from './LabeledSelect';
import { OPERATOR_OPTIONS, anchorOptionsOf, sourceRefOf, targetRefOf, withOption } from './ruleEditorOptions';

interface RuleFieldsEditorProps {
  idBase: string;
  step: FormStep;
  rule: FieldRule;
  catalog: readonly RuleFieldOption[];
  onChange: (patch: Partial<FieldRule>) => void;
}

export function RuleFieldsEditor({ idBase, step, rule, catalog, onChange }: RuleFieldsEditorProps) {
  const sourceRef = sourceRefOf(rule, step.id);
  const targetRef = targetRefOf(rule);
  const fieldOptions = catalog.map((item) => ({ value: item.ref, label: item.label }));

  const changeSource = (nextRef: string) => {
    const picked = findRuleField(catalog, nextRef);
    if (picked?.localFieldId) {
      onChange({ field: picked.localFieldId, left: undefined });
      return;
    }
    onChange({ left: { ref: nextRef } });
  };

  const changeTarget = (nextRef: string) => {
    const picked = findRuleField(catalog, nextRef);
    const patch: Partial<FieldRule> = { right: { ref: nextRef } };
    if (picked?.localFieldId && rule.left !== undefined) patch.field = picked.localFieldId;
    onChange(patch);
  };

  const changeAnchor = (nextField: string) => {
    const left = sourceRef === `${step.id}.${nextField}` ? undefined : { ref: sourceRef };
    onChange({ field: nextField, left });
  };

  return (
    <div className="grid min-w-0 gap-3 rounded-md border border-border bg-muted/30 p-3 sm:grid-cols-2">
      <LabeledSelect
        id={`${idBase}-source`}
        label="Source field"
        value={sourceRef}
        options={withOption(fieldOptions, sourceRef)}
        onChange={changeSource}
      />
      <LabeledSelect
        id={`${idBase}-operator`}
        label="Operator"
        value={rule.operator}
        options={OPERATOR_OPTIONS}
        onChange={(value) => onChange({ operator: value as RuleOperator })}
      />
      <LabeledSelect
        id={`${idBase}-target`}
        label="Target field"
        value={targetRef}
        options={withOption(fieldOptions, targetRef)}
        onChange={changeTarget}
      />
      <LabeledSelect
        id={`${idBase}-anchor`}
        label="Show message on"
        value={rule.field}
        options={anchorOptionsOf(step, rule.field)}
        onChange={changeAnchor}
      />
    </div>
  );
}
