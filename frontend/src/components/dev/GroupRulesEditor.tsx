// Builder for a group's validation rules: the column total (sumOf) and the
// row rules (validation.rows: any row or every row must match).

import { Button } from "@/components/ui/button";
import type { FormField, GroupRowRule } from "@/lib/forms/types";
import { GroupSumEditor } from "./GroupSumEditor";
import {
  GroupRowRuleEditor,
  defaultOperator,
  operatorsFor,
} from "./GroupRowRuleEditor";

interface GroupRulesEditorProps {
  field: FormField;
  // Fields of the group's own step.
  stepFields: FormField[];
  onUpdate: (field: FormField) => void;
}

export function GroupRulesEditor({
  field,
  stepFields,
  onUpdate,
}: GroupRulesEditorProps) {
  const numberFields = stepFields.filter((f) => f.type === "number");
  const children = field.children ?? [];
  const columns = children.filter((child) => operatorsFor(child).length > 0);
  // A saved rule stays editable (and removable) even if no column can be compared.
  const ruleColumns = columns.length > 0 ? columns : children;
  const rules = field.validation?.rows ?? [];

  const setRules = (next: GroupRowRule[]) => {
    const { rows: _old, ...rest } = field.validation ?? {};
    onUpdate({
      ...field,
      validation: next.length > 0 ? { ...rest, rows: next } : rest,
    });
  };

  const add = () => {
    const child = columns[0];
    setRules([
      ...rules,
      {
        aggregate: { kind: "anyRow", child: child.id },
        operator: defaultOperator(child),
        value: "",
      },
    ]);
  };

  return (
    <section
      aria-labelledby={`${field.id}-rules-heading`}
      className="space-y-3"
    >
      <h4
        id={`${field.id}-rules-heading`}
        className="text-xs font-semibold uppercase tracking-[0.08em] text-muted-foreground"
      >
        Row validation
      </h4>
      <GroupSumEditor
        field={field}
        numberFields={numberFields}
        onUpdate={onUpdate}
      />
      {ruleColumns.length > 0 &&
        rules.map((rule, index) => (
          <GroupRowRuleEditor
            key={index}
            id={`${field.id}-rule-${index}`}
            index={index}
            rule={rule}
            columns={ruleColumns}
            onUpdate={(next) =>
              setRules(rules.map((r, i) => (i === index ? next : r)))
            }
            onRemove={() => setRules(rules.filter((_, i) => i !== index))}
          />
        ))}
      <Button
        type="button"
        size="sm"
        variant="outline"
        onClick={add}
        disabled={columns.length === 0}
      >
        Add row rule
      </Button>
    </section>
  );
}
