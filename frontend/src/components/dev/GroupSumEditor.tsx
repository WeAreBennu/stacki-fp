// Builder for a group's validation.sumOf: the rows of one child column must
// add up to a number field of the same step.

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import type { FormField } from "@/lib/forms/types";
import { LabeledSelect } from "./LabeledSelect";

interface GroupSumEditorProps {
  field: FormField;
  // Number fields of the group's own step, the totals a column can equal.
  numberFields: FormField[];
  onUpdate: (field: FormField) => void;
}

const optionsOf = (fields: FormField[]) =>
  fields.map((f) => ({ value: f.id, label: f.label }));

export function GroupSumEditor({
  field,
  numberFields,
  onUpdate,
}: GroupSumEditorProps) {
  const sumOf = field.validation?.sumOf;
  const columns = (field.children ?? []).filter(
    (child) => child.type === "number",
  );
  const canSum = columns.length > 0 && numberFields.length > 0;
  const id = `${field.id}-sum`;

  const setSum = (next: typeof sumOf) => {
    const { sumOf: _old, ...rest } = field.validation ?? {};
    onUpdate({ ...field, validation: next ? { ...rest, sumOf: next } : rest });
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2">
        <Checkbox
          id={`${id}-on`}
          checked={!!sumOf}
          disabled={!canSum && !sumOf}
          aria-describedby={canSum ? undefined : `${id}-hint`}
          onCheckedChange={(on) =>
            setSum(
              on === true
                ? { child: columns[0].id, equalsField: numberFields[0].id }
                : undefined,
            )
          }
        />
        <Label htmlFor={`${id}-on`} className="text-xs">
          A column must add up to a field
        </Label>
      </div>
      {!canSum && (
        <p id={`${id}-hint`} className="text-xs text-muted-foreground">
          Needs a number child field and a number field in this step.
        </p>
      )}
      {sumOf && (
        <div className="grid grid-cols-2 gap-3">
          <LabeledSelect
            id={`${id}-column`}
            label="Column to add up"
            value={sumOf.child}
            options={optionsOf(columns)}
            placeholder="Choose a column"
            onChange={(child) => setSum({ ...sumOf, child })}
          />
          <LabeledSelect
            id={`${id}-equals`}
            label="Must equal field"
            value={sumOf.equalsField}
            options={optionsOf(numberFields)}
            placeholder="Choose a field"
            onChange={(equalsField) => setSum({ ...sumOf, equalsField })}
          />
        </div>
      )}
    </div>
  );
}
