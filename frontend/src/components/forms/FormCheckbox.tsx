import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { FieldHelp } from './FieldHelp';
import { FieldError } from './FieldError';
import { fieldStack } from './fieldStyles';

interface FormCheckboxProps {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  helpText?: string;
  error?: string;
}

export function FormCheckbox({ label, checked, onChange, helpText, error }: FormCheckboxProps) {
  return (
    <div className={fieldStack}>
      <div className="flex items-center gap-2">
        <Checkbox checked={checked} onCheckedChange={onChange} />
        <Label className="text-sm font-normal text-foreground">{label}</Label>
        {helpText && <FieldHelp label={label} text={helpText} />}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}
