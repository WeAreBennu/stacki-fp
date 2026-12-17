// Operator, function, and field picker controls for the formula editor.

import { Button } from '@/components/ui/button';
import type { FormulaFieldOption } from '@/lib/forms/formulaValidation';
import { LabeledSelect } from './LabeledSelect';

interface TokenButton {
  text: string;
  token: string;
  label: string;
  cursorOffset?: number;
}

const OPERATORS: readonly TokenButton[] = [
  { text: '+', token: ' + ', label: 'Insert plus' },
  { text: '-', token: ' - ', label: 'Insert minus' },
  { text: '*', token: ' * ', label: 'Insert multiply' },
  { text: '/', token: ' / ', label: 'Insert divide' },
  { text: '(', token: '(', label: 'Insert open parenthesis' },
  { text: ')', token: ')', label: 'Insert close parenthesis' },
];

const FUNCTIONS: readonly TokenButton[] = [
  { text: 'min()', token: 'min()', label: 'Insert min function', cursorOffset: 4 },
  { text: 'max()', token: 'max()', label: 'Insert max function', cursorOffset: 4 },
  { text: 'round()', token: 'round()', label: 'Insert round function', cursorOffset: 6 },
];

interface FormulaToolbarProps {
  idBase: string;
  fields: readonly FormulaFieldOption[];
  onInsert: (token: string, cursorOffset?: number) => void;
}

export function FormulaToolbar({ idBase, fields, onInsert }: FormulaToolbarProps) {
  const fieldOptions = fields.map((field) => ({ value: field.ref, label: field.label }));

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Operators and functions">
        {OPERATORS.map((item) => (
          <Button
            key={item.text}
            type="button"
            variant="outline"
            size="sm"
            aria-label={item.label}
            className="min-w-8 cursor-pointer font-mono max-sm:min-h-11 max-sm:min-w-11"
            onClick={() => onInsert(item.token)}
          >
            {item.text}
          </Button>
        ))}
        <span className="mx-1 h-5 w-px bg-border" aria-hidden="true" />
        {FUNCTIONS.map((item) => (
          <Button
            key={item.text}
            type="button"
            variant="outline"
            size="sm"
            aria-label={item.label}
            className="cursor-pointer font-mono max-sm:min-h-11"
            onClick={() => onInsert(item.token, item.cursorOffset)}
          >
            {item.text}
          </Button>
        ))}
      </div>

      {fields.length === 0 ? (
        <p className="rounded-md border border-dashed border-input p-2.5 text-xs text-muted-foreground">
          No other numeric or unit fields exist in this form yet. Add one to reference it here.
        </p>
      ) : (
        <div className="min-w-0 [&_[data-slot=select-trigger]]:w-full [&_[data-slot=select-trigger]]:max-sm:min-h-11">
          <LabeledSelect
            id={`${idBase}-formula-field`}
            label="Insert field"
            value=""
            placeholder="Choose a numeric field"
            options={fieldOptions}
            onChange={(ref) => {
              if (ref) onInsert(ref);
            }}
          />
        </div>
      )}
    </div>
  );
}
