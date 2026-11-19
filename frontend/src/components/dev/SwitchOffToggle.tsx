// Builder toggle: switch a field or step off without deleting it (#123).
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface SwitchOffToggleProps {
  id: string;
  of: 'field' | 'step';
  checked: boolean;
  onChange: (disabled: boolean) => void;
}

export function SwitchOffToggle({ id, of, checked, onChange }: SwitchOffToggleProps) {
  const hintId = `${id}-hint`;
  return (
    <div className="flex items-start gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(next) => onChange(next === true)} aria-describedby={hintId} />
      <div>
        <Label htmlFor={id} className="text-sm">Switched off</Label>
        <p id={hintId} className="text-xs text-muted-foreground">
          New drafts leave this {of} out. Orders already started or submitted keep it.
        </p>
      </div>
    </div>
  );
}

// Sets or clears the flag; a saved field or step never carries `disabled: false`.
export function setDisabled<T extends { disabled?: boolean }>(item: T, disabled: boolean): T {
  const { disabled: _dropped, ...rest } = item;
  return (disabled ? { ...rest, disabled: true } : rest) as T;
}
