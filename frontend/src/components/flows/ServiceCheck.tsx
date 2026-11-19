// One labelled checkbox in the services fieldset (wafer prep or a build type),
// with a one-line description tied to it for screen readers (#200).
import { Checkbox } from '@/components/ui/checkbox';
import { Label } from '@/components/ui/label';

interface ServiceCheckProps {
  id: string;
  label: string;
  description: string;
  checked: boolean;
  onCheckedChange(checked: boolean): void;
}

export function ServiceCheck({ id, label, description, checked, onCheckedChange }: ServiceCheckProps) {
  const descriptionId = `${id}-description`;
  return (
    <div className="flex items-start gap-2">
      <Checkbox id={id} checked={checked} onCheckedChange={onCheckedChange} aria-describedby={descriptionId} className="mt-0.5" />
      <div className="flex flex-col gap-0.5">
        <Label htmlFor={id} className="font-normal">{label}</Label>
        <p id={descriptionId} className="text-xs text-muted-foreground">{description}</p>
      </div>
    </div>
  );
}
