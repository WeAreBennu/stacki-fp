// Builder control that marks a field confidential (ITAR controlled).

import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface FieldConfidentialToggleProps {
  fieldId: string;
  checked: boolean;
  onChange: (confidential: boolean) => void;
}

export function FieldConfidentialToggle({ fieldId, checked, onChange }: FieldConfidentialToggleProps) {
  const id = `field-confidential-${fieldId}`;
  const helpId = `${id}-help`;

  return (
    <div className="flex items-start gap-2">
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
        aria-describedby={helpId}
        className="mt-0.5"
      />
      <div>
        <Label htmlFor={id} className="text-xs">Confidential (ITAR controlled)</Label>
        <p id={helpId} className="text-xs text-muted-foreground">
          Encrypted when saved. Only the submitter and verified US persons can see the value, and the form and its
          submissions carry the ITAR marking.
        </p>
      </div>
    </div>
  );
}
