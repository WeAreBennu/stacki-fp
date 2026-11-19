// "I'm not sure, QP will help" (#122): marks the field for QP instead of
// blocking submit. While checked the field's own input is disabled.
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface UnsureChoiceProps {
  fieldId: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export const unsureIdOf = (fieldId: string) => `${fieldId}-unsure`;

export function UnsureChoice({ fieldId, checked, onChange }: UnsureChoiceProps) {
  const id = unsureIdOf(fieldId);
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={(next) => onChange(next === true)} />
      <Label htmlFor={id} className="text-xs font-normal">I&apos;m not sure, QP will help</Label>
    </div>
  );
}
