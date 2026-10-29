// Field Editor - Min/Max limits for number and unit fields, with their
// custom error messages. A unit field stores each limit with the unit it is
// written in (minUnit / maxUnit), defaulting to the first listed unit.

import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { UnitSelect } from '@/components/forms/UnitSelect';
import type { FieldValidation, FormField } from '@/lib/forms/types';

interface FieldEditorLimitsProps {
  field: FormField;
  updateValidation: (patch: Partial<FieldValidation>) => void;
}

type Limit = 'min' | 'max';

const TITLES: Record<Limit, string> = { min: 'Min', max: 'Max' };
const PLACEHOLDERS: Record<Limit, string> = { min: 'No minimum', max: 'No maximum' };

export function limitUnitOf(field: FormField, limit: Limit): string | undefined {
  if (field.type !== 'unit') return undefined;
  return field.validation?.[`${limit}Unit`] ?? field.units?.[0]?.value;
}

export function defaultLimitMessage(field: FormField, limit: Limit): string {
  const unit = limitUnitOf(field, limit);
  const amount = `${field.validation?.[limit]}${unit ? ` ${unit}` : ''}`;
  return limit === 'min' ? `Value must be at least ${amount}` : `Value must be at most ${amount}`;
}

export function FieldEditorLimits({ field, updateValidation }: FieldEditorLimitsProps) {
  const isUnit = field.type === 'unit';

  const setLimit = (limit: Limit, raw: string) => {
    const value = raw === '' ? undefined : Number(raw);
    updateValidation(isUnit ? { [limit]: value, [`${limit}Unit`]: limitUnitOf(field, limit) } : { [limit]: value });
  };

  const limitInput = (limit: Limit) => (
    <div>
      <Label className="text-xs">{TITLES[limit]}</Label>
      <div className="flex gap-2">
        <Input
          type="number"
          value={field.validation?.[limit] ?? ''}
          onChange={(e) => setLimit(limit, e.target.value)}
          placeholder={PLACEHOLDERS[limit]}
          aria-label={TITLES[limit]}
          className="text-sm"
        />
        {isUnit && (
          <UnitSelect
            units={field.units ?? []}
            value={limitUnitOf(field, limit) ?? ''}
            onChange={(unit) => updateValidation({ [`${limit}Unit`]: unit })}
            label={`${TITLES[limit]} unit`}
          />
        )}
      </div>
    </div>
  );

  const messageInput = (limit: Limit) =>
    field.validation?.[limit] !== undefined && (
      <div className="space-y-1">
        <Label className="text-xs text-muted-foreground">{TITLES[limit]} error message</Label>
        <Input
          value={field.validation?.[`${limit}Message`] || ''}
          onChange={(e) => updateValidation({ [`${limit}Message`]: e.target.value })}
          placeholder={defaultLimitMessage(field, limit)}
          aria-label={`${TITLES[limit]} error message`}
          className="text-sm"
        />
      </div>
    );

  return (
    <div className="space-y-2">
      <div className={isUnit ? 'space-y-2' : 'grid grid-cols-2 gap-2'}>
        {limitInput('min')}
        {limitInput('max')}
      </div>
      {messageInput('min')}
      {messageInput('max')}
    </div>
  );
}
