// Visual formula editor for auto-calculated number and unit fields.

import { useRef } from 'react';
import { AlertCircle } from 'lucide-react';
import { alertDestructive } from '@/components/admin/adminStyles';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { eyebrow } from '@/components/ui/traveler';
import {
  getFormulaFields,
  insertFormulaToken,
  isCalculableField,
  validateFormula,
} from '@/lib/forms/formulaValidation';
import type { FormField, FormStep } from '@/lib/forms/types';
import { FormulaTester } from './FormulaTester';
import { FormulaToolbar } from './FormulaToolbar';
import { LabeledSelect } from './LabeledSelect';

interface FormulaEditorProps {
  field: FormField;
  allSteps: FormStep[];
  currentStepId: string;
  onUpdate: (field: FormField) => void;
}

export function hasFormulaEditor(field: Pick<FormField, 'type'>, nested = false): boolean {
  return !nested && isCalculableField(field);
}

export function FormulaEditor({ field, allSteps, currentStepId, onUpdate }: FormulaEditorProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const selfRef = `${currentStepId}.${field.id}`;
  const availableFields = getFormulaFields(allSteps, selfRef);
  const calc = field.calculate;

  if (!calc) {
    return (
      <div className="space-y-2">
        <p className={eyebrow}>Auto-calculation</p>
        <div className="space-y-2.5 rounded-md border border-border bg-muted p-3">
          <p className="text-sm text-muted-foreground">
            No formula set. Add a formula to calculate this field automatically from other numeric answers.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="cursor-pointer"
            onClick={() => onUpdate({ ...field, calculate: { formula: '', dependencies: [] } })}
          >
            Add formula
          </Button>
        </div>
      </div>
    );
  }

  const inputId = `${field.id}-formula`;
  const hintId = `${inputId}-hint`;
  const errorId = `${inputId}-error`;
  const validation = validateFormula(calc.formula, allSteps, selfRef);
  const units = field.type === 'unit' ? (field.units ?? []) : [];

  const updateFormula = (formula: string) => {
    const next = validateFormula(formula, allSteps, selfRef);
    onUpdate({ ...field, calculate: { ...calc, formula, dependencies: next.valid ? next.refs : [] } });
  };

  const handleInsert = (token: string, cursorOffset?: number) => {
    const el = inputRef.current;
    const start = el?.selectionStart ?? calc.formula.length;
    const end = el?.selectionEnd ?? calc.formula.length;
    const { value, cursor } = insertFormulaToken(calc.formula, token, start, end, cursorOffset);
    updateFormula(value);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(cursor, cursor);
    });
  };

  const removeFormula = () => {
    const { calculate: _removed, ...rest } = field;
    onUpdate(rest);
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <p className={eyebrow}>Auto-calculation</p>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="cursor-pointer text-destructive hover:text-destructive"
          onClick={removeFormula}
        >
          Remove formula
        </Button>
      </div>

      <div className="space-y-1">
        <Label htmlFor={inputId} className="text-xs">Formula</Label>
        <Input
          ref={inputRef}
          id={inputId}
          value={calc.formula}
          onChange={(event) => updateFormula(event.target.value)}
          placeholder="e.g., dicing.x_index - dicing.street_width"
          aria-invalid={!validation.valid}
          aria-describedby={validation.valid ? hintId : errorId}
          className="bg-card font-mono text-sm max-sm:min-h-11"
        />
        <p id={hintId} className="text-xs text-muted-foreground">
          Use step.field references, +, -, *, /, parentheses, and min, max, or round.
        </p>
      </div>

      <FormulaToolbar idBase={field.id} fields={availableFields} onInsert={handleInsert} />

      {units.length > 0 && (
        <div className="min-w-0 [&_[data-slot=select-trigger]]:w-full [&_[data-slot=select-trigger]]:max-sm:min-h-11">
          <LabeledSelect
            id={`${field.id}-formula-unit`}
            label="Result unit"
            value={calc.unit ?? units[0].value}
            options={units.map((unit) => ({ value: unit.value, label: `${unit.label} (${unit.value})` }))}
            onChange={(unit) => onUpdate({ ...field, calculate: { ...calc, unit } })}
          />
        </div>
      )}

      {!validation.valid && (
        <div id={errorId} role="alert" className={alertDestructive}>
          <AlertCircle aria-hidden="true" />
          <span>{validation.error}</span>
        </div>
      )}

      {validation.valid && (
        <FormulaTester idBase={field.id} refs={validation.refs} tree={validation.tree} fields={availableFields} />
      )}
    </div>
  );
}
