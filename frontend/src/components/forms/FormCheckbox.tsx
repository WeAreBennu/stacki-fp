import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';
import { Info } from 'lucide-react';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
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
        {helpText && (
          <Tooltip>
            <TooltipTrigger
              aria-label="Help"
              className="inline-flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 hover:text-foreground"
            >
              <Info className="size-4" aria-hidden="true" />
            </TooltipTrigger>
            <TooltipContent>
              <p className="max-w-xs">{helpText}</p>
            </TooltipContent>
          </Tooltip>
        )}
      </div>
      {error && <FieldError>{error}</FieldError>}
    </div>
  );
}
