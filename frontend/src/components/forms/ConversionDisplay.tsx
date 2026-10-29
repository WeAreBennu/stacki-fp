// Live list of a value converted into every unit configured on the field.
// aria-live="polite" rather than the codebase's usual role="alert": this
// updates on every keystroke, so an assertive interruption would be noisy.

import { cn } from '@/lib/utils';
import type { UnitConversion } from './useUnitConversion';

interface ConversionDisplayProps {
  conversions: UnitConversion[];
  currentUnit: string;
}

export function ConversionDisplay({ conversions, currentUnit }: ConversionDisplayProps) {
  if (conversions.length === 0) return null;

  return (
    <ul
      role="status"
      aria-live="polite"
      className="flex flex-wrap gap-x-4 gap-y-1 font-mono text-xs text-muted-foreground tabular-nums"
    >
      {conversions.map(c => (
        <li key={c.unit} className={cn(c.unit === currentUnit && 'text-foreground')}>
          {c.formatted} {c.label}
        </li>
      ))}
    </ul>
  );
}
