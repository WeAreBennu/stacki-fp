// The inputs of a field with options: a select, a radio list or a checkbox
// list. Options that are unavailable but shown (#117, whenUnavailable
// 'disable') are greyed out and carry their reason.
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Checkbox } from '@/components/ui/checkbox';
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group';
import { unavailableReason, type ShownOption } from '@/lib/forms/optionVisibility';
import type { FormField } from '@/lib/forms/types';

export type OptionKind = 'select' | 'radio' | 'checkboxes';

interface OptionInputsProps {
  kind: OptionKind;
  field: FormField;
  shown: readonly ShownOption[];
  value: any;
  onChange: (value: any) => void;
  readOnly: boolean;
  invalid: boolean;
  describedBy?: string;
}

const reasonClass = 'text-xs text-muted-foreground';

function OptionRow({ id, shown, children }: { id: string; shown: ShownOption; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center gap-x-2">
      {children}
      <Label htmlFor={id} className={shown.available ? 'font-normal' : 'font-normal text-muted-foreground'}>
        {shown.option.label}
      </Label>
      {!shown.available && <span id={`${id}-reason`} className={`basis-full pl-6 ${reasonClass}`}>{unavailableReason(shown.option)}</span>}
    </div>
  );
}

export function OptionInputs({ kind, field, shown, value, onChange, readOnly, invalid, describedBy }: OptionInputsProps) {
  const idOf = (shownOption: ShownOption) => `${field.id}-${shownOption.option.value}`;
  const reasonOf = (shownOption: ShownOption) => (shownOption.available ? undefined : `${idOf(shownOption)}-reason`);

  if (kind === 'select') {
    return (
      <Select items={shown.map((s) => s.option)} value={value || ''} onValueChange={onChange} disabled={readOnly}>
        <SelectTrigger id={field.id} className="w-full" aria-invalid={invalid} aria-describedby={describedBy}>
          <SelectValue placeholder={field.placeholder || 'Choose...'} />
        </SelectTrigger>
        <SelectContent>
          {shown.map((s) => (
            <SelectItem key={s.option.value} value={s.option.value} disabled={!s.available}>
              {s.option.label}
              {!s.available && <span className={reasonClass}>{unavailableReason(s.option)}</span>}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    );
  }

  if (kind === 'radio') {
    return (
      <RadioGroup value={value || ''} onValueChange={onChange} disabled={readOnly}>
        {shown.map((s) => (
          <OptionRow key={s.option.value} id={idOf(s)} shown={s}>
            <RadioGroupItem
              value={s.option.value}
              id={idOf(s)}
              disabled={!s.available}
              aria-invalid={invalid || undefined}
              aria-describedby={reasonOf(s)}
            />
          </OptionRow>
        ))}
      </RadioGroup>
    );
  }

  const selected: string[] = Array.isArray(value) ? value : [];
  return (
    <div className="flex flex-col gap-3">
      {shown.map((s) => (
        <OptionRow key={s.option.value} id={idOf(s)} shown={s}>
          <Checkbox
            id={idOf(s)}
            checked={selected.includes(s.option.value)}
            onCheckedChange={(checked) =>
              onChange(checked ? [...selected, s.option.value] : selected.filter((v) => v !== s.option.value))
            }
            disabled={readOnly || !s.available}
            aria-invalid={invalid || undefined}
            aria-describedby={reasonOf(s)}
          />
        </OptionRow>
      ))}
    </div>
  );
}
