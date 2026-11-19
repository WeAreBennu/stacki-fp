// Builder toggle for internal (QP only) fields and steps (#121).
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface InternalToggleProps {
  id: string;
  // What is internal: "field" or "step", for the hint.
  of: 'field' | 'step';
  checked: boolean;
  onChange: (internal: boolean) => void;
}

export function InternalToggle({ id, of, checked, onChange }: InternalToggleProps) {
  const hintId = `${id}-hint`;
  return (
    <div className="flex items-start gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(next) => onChange(next === true)} aria-describedby={hintId} />
      <div>
        <Label htmlFor={id} className="text-sm">Internal (QP only)</Label>
        <p id={hintId} className="text-xs text-muted-foreground">
          Clients never see this {of}. Admins and developers fill it in on the submission page.
        </p>
      </div>
    </div>
  );
}
