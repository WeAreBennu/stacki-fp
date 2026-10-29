// One rule of a group's validation.rows: any row or every row, a column, a
// comparison, a value and the message shown when the rule fails.

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import type {
  ComparisonOperator,
  FormField,
  GroupRowRule,
} from "@/lib/forms/types";
import { firstValidOperator, operatorsForType } from "./conditionalLogicShared";
import { LabeledSelect } from "./LabeledSelect";

const KINDS = [
  { value: "anyRow", label: "Any row matches" },
  { value: "allRows", label: "Every row matches" },
];

const hasOptions = (child: FormField) => (child.options?.length ?? 0) > 0;
export const operatorsFor = (child: FormField) =>
  operatorsForType(child.type, hasOptions(child));
export const defaultOperator = (child: FormField): ComparisonOperator =>
  firstValidOperator(child.type, hasOptions(child)) ?? "eq";

interface GroupRowRuleEditorProps {
  id: string;
  index: number;
  rule: GroupRowRule;
  // Children a rule can test (at least one).
  columns: FormField[];
  onUpdate: (rule: GroupRowRule) => void;
  onRemove: () => void;
}

export function GroupRowRuleEditor({
  id,
  index,
  rule,
  columns,
  onUpdate,
  onRemove,
}: GroupRowRuleEditorProps) {
  const child =
    columns.find((c) => c.id === rule.aggregate.child) ?? columns[0];
  const optionValues =
    hasOptions(child) && ["eq", "neq", "in"].includes(rule.operator);
  // A number column compares numbers: "eq" is strict, so "6" would never match 6.
  const toValue = (raw: string) =>
    child.type === "number" && raw !== "" ? Number(raw) : raw;

  const setColumn = (childId: string) => {
    // The id comes from the column options, so it is always found.
    const next = columns.find((c) => c.id === childId)!;
    onUpdate({
      ...rule,
      aggregate: { ...rule.aggregate, child: next.id },
      operator: defaultOperator(next),
      value: "",
    });
  };

  return (
    <div
      role="group"
      aria-label={`Row rule ${index + 1}`}
      className="rounded-lg border border-border bg-card p-3 space-y-2"
    >
      <div className="grid grid-cols-2 gap-3">
        <LabeledSelect
          id={`${id}-kind`}
          label="Rows to check"
          value={rule.aggregate.kind}
          options={KINDS}
          onChange={(kind) =>
            onUpdate({
              ...rule,
              aggregate: {
                ...rule.aggregate,
                kind: kind as "anyRow" | "allRows",
              },
            })
          }
        />
        <LabeledSelect
          id={`${id}-column`}
          label="Column"
          value={child.id}
          options={columns.map((c) => ({ value: c.id, label: c.label }))}
          onChange={setColumn}
        />
        <LabeledSelect
          id={`${id}-operator`}
          label="Condition"
          value={rule.operator}
          options={operatorsFor(child)}
          onChange={(operator) =>
            onUpdate({
              ...rule,
              operator: operator as ComparisonOperator,
              value: "",
            })
          }
        />
        {optionValues ? (
          <LabeledSelect
            id={`${id}-value`}
            label="Value"
            value={String(rule.value ?? "")}
            options={child.options!}
            placeholder="Choose a value"
            onChange={(value) => onUpdate({ ...rule, value })}
          />
        ) : (
          <div>
            <Label htmlFor={`${id}-value`} className="text-xs">
              Value
            </Label>
            <Input
              id={`${id}-value`}
              type={child.type === "number" ? "number" : "text"}
              value={String(rule.value ?? "")}
              onChange={(e) =>
                onUpdate({ ...rule, value: toValue(e.target.value) })
              }
              className="bg-card text-sm"
            />
          </div>
        )}
      </div>
      <div className="flex items-end gap-3">
        <div className="flex-1">
          <Label htmlFor={`${id}-message`} className="text-xs">
            Error message
          </Label>
          <Input
            id={`${id}-message`}
            value={rule.message ?? ""}
            onChange={(e) =>
              onUpdate({ ...rule, message: e.target.value || undefined })
            }
            className="bg-card text-sm"
          />
        </div>
        <Button type="button" size="sm" variant="outline" onClick={onRemove}>
          {`Remove row rule ${index + 1}`}
        </Button>
      </div>
    </div>
  );
}
