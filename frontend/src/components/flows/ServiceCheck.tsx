// One labelled checkbox in the services fieldset (wafer prep or a build type).
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface ServiceCheckProps {
  id: string;
  label: string;
  checked: boolean;
  onCheckedChange(checked: boolean): void;
}

export function ServiceCheck({ id, label, checked, onCheckedChange }: ServiceCheckProps) {
  return (
    <div className="flex items-center gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} />
      <Label htmlFor={id} className="font-normal">{label}</Label>
    </div>
  );
}
