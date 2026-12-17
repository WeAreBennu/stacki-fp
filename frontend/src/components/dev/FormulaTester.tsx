// Inline tester for evaluating a valid formula against sample dependency values.

import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { eyebrow } from '@/components/ui/traveler';
import type { FormulaNode } from '@/lib/forms/formula';
import { testFormula, type FormulaFieldOption } from '@/lib/forms/formulaValidation';

interface FormulaTesterProps {
  idBase: string;
  refs: readonly string[];
  tree: FormulaNode;
  fields: readonly FormulaFieldOption[];
}

export function FormulaTester({ idBase, refs, tree, fields }: FormulaTesterProps) {
  const [samples, setSamples] = useState<Record<string, string>>({});
  const fieldByRef = new Map(fields.map((field) => [field.ref, field]));
  const hasUnitRef = refs.some((ref) => fieldByRef.get(ref)?.type === 'unit');
  const result = testFormula(tree, refs, samples);

  return (
    <div className="space-y-3 rounded-md border border-border bg-muted/50 p-3">
      <p className={eyebrow}>Test formula</p>

      {refs.length > 0 && (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {refs.map((ref) => {
            const inputId = `${idBase}-sample-${ref.replace(/\./g, '-')}`;
            const label = fieldByRef.get(ref)?.fieldLabel ?? ref;
            return (
              <div key={ref} className="min-w-0 space-y-1">
                <Label htmlFor={inputId} className="block truncate text-xs">
                  {label} <span className="font-mono text-muted-foreground">({ref})</span>
                </Label>
                <Input
                  id={inputId}
                  type="number"
                  step="any"
                  inputMode="decimal"
                  value={samples[ref] ?? ''}
                  placeholder="0"
                  onChange={(event) => setSamples((prev) => ({ ...prev, [ref]: event.target.value }))}
                  className="bg-card font-mono text-sm tabular-nums max-sm:min-h-11"
                />
              </div>
            );
          })}
        </div>
      )}

      {hasUnitRef && (
        <p className="text-xs text-muted-foreground">
          At runtime, unit fields convert to their base unit before computing.
        </p>
      )}

      {result.status === 'incomplete' && (
        <p role="status" className="text-xs text-muted-foreground">
          Enter a sample number for each referenced field to preview the result.
        </p>
      )}
      {result.status === 'error' && (
        <p role="alert" className="text-xs font-medium text-destructive">
          {result.message}
        </p>
      )}
      {result.status === 'ok' && (
        <p role="status" className="text-sm text-foreground">
          Result: <strong className="font-mono tabular-nums">{result.value}</strong>
        </p>
      )}
    </div>
  );
}
