// Inline tester that runs one field-to-field rule against sample values.
import { useState } from 'react';
import { CircleAlert, CircleCheck, Play, TriangleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { findRuleField, type RuleFieldOption } from '@/lib/forms/ruleFieldCatalog';
import { evaluateRuleSample } from '@/lib/forms/ruleTest';
import type { FieldRule } from '@/lib/forms/ruleTypes';
import { LabeledSelect } from './LabeledSelect';
import { DEFAULT_UNITS, sourceRefOf, targetRefOf } from './ruleEditorOptions';

interface RuleOperandTestProps {
  idBase: string;
  stepId: string;
  rule: FieldRule;
  catalog: readonly RuleFieldOption[];
}

interface SampleFieldProps {
  id: string;
  label: string;
  unitLabel: string;
  value: string;
  unit: string;
  units?: readonly string[];
  onValueChange: (value: string) => void;
  onUnitChange: (unit: string) => void;
}

function SampleField({ id, label, unitLabel, value, unit, units, onValueChange, onUnitChange }: SampleFieldProps) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-[1fr_6rem]">
      <div className={units ? 'min-w-0' : 'min-w-0 sm:col-span-2'}>
        <Label htmlFor={id} className="text-xs">{label}</Label>
        <Input id={id} className="max-sm:min-h-11" value={value} onChange={(e) => onValueChange(e.target.value)} />
      </div>
      {units && (
        <LabeledSelect
          id={`${id}-unit`}
          label={unitLabel}
          value={unit}
          options={units.map((u) => ({ value: u, label: u }))}
          onChange={onUnitChange}
        />
      )}
    </div>
  );
}

export function RuleOperandTest({ idBase, stepId, rule, catalog }: RuleOperandTestProps) {
  const sourceField = findRuleField(catalog, sourceRefOf(rule, stepId));
  const targetField = findRuleField(catalog, targetRefOf(rule));
  const sourceUnits = sourceField?.type === 'unit' ? (sourceField.units ?? DEFAULT_UNITS) : undefined;
  const targetUnits = targetField?.type === 'unit' ? (targetField.units ?? DEFAULT_UNITS) : undefined;

  const [sourceValue, setSourceValue] = useState('');
  const [sourceUnit, setSourceUnit] = useState(sourceUnits?.[0] ?? DEFAULT_UNITS[0]);
  const [targetValue, setTargetValue] = useState('');
  const [targetUnit, setTargetUnit] = useState(targetUnits?.[0] ?? DEFAULT_UNITS[0]);
  const [tested, setTested] = useState(false);

  const outcome = tested
    ? evaluateRuleSample(rule.operator, rule.severity, rule.message, {
        sourceValue,
        sourceUnit: sourceUnits ? sourceUnit : undefined,
        sourceIsUnit: Boolean(sourceUnits),
        targetValue,
        targetUnit: targetUnits ? targetUnit : undefined,
        targetIsUnit: Boolean(targetUnits),
      })
    : null;

  return (
    <div className="space-y-3 rounded-md border border-border bg-muted/30 p-3">
      <p className="text-xs font-semibold text-foreground">Test with sample values</p>
      <div className="grid min-w-0 gap-3 sm:grid-cols-2">
        <SampleField
          id={`${idBase}-test-source`} label="Sample source value" unitLabel="Source unit"
          value={sourceValue} unit={sourceUnit} units={sourceUnits}
          onValueChange={setSourceValue} onUnitChange={setSourceUnit}
        />
        <SampleField
          id={`${idBase}-test-target`} label="Sample target value" unitLabel="Target unit"
          value={targetValue} unit={targetUnit} units={targetUnits}
          onValueChange={setTargetValue} onUnitChange={setTargetUnit}
        />
      </div>
      <Button type="button" variant="outline" size="sm" onClick={() => setTested(true)}>
        <Play className="size-4" aria-hidden="true" />
        Run test
      </Button>
      {outcome?.status === 'pass' && (
        <Alert variant="success">
          <CircleCheck className="size-4" aria-hidden="true" />
          <AlertDescription>{outcome.summary}</AlertDescription>
        </Alert>
      )}
      {outcome?.status === 'fail' && (
        <Alert variant={outcome.severity === 'error' ? 'destructive' : 'caution'}>
          {outcome.severity === 'error'
            ? <CircleAlert className="size-4" aria-hidden="true" />
            : <TriangleAlert className="size-4" aria-hidden="true" />}
          <AlertDescription>{outcome.message}</AlertDescription>
        </Alert>
      )}
      {(outcome?.status === 'incomplete' || outcome?.status === 'invalid') && (
        <Alert variant="default">
          <CircleAlert className="size-4" aria-hidden="true" />
          <AlertDescription>{outcome.reason}</AlertDescription>
        </Alert>
      )}
    </div>
  );
}
