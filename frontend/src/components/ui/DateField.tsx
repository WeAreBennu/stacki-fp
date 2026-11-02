// A date control that opens the portal calendar. Native date inputs keep
// the browser's own popup, which cannot take these styles.

import { useState } from 'react';
import { Calendar as CalendarIcon } from 'lucide-react';
import { Calendar } from '@/components/ui/calendar';
import { Button } from '@/components/ui/button';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { fieldClass } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';

export function parseIsoDate(value: string): Date | undefined {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return undefined;
  // Built from integers, so it is always a valid Date; an out-of-range day
  // rolls over into the next month.
  return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
}

export function formatDateField(value: string): string {
  const date = parseIsoDate(value);
  if (!date) return '';
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${month} / ${day} / ${date.getFullYear()}`;
}

function toIso(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${date.getFullYear()}-${month}-${day}`;
}

interface DateFieldProps {
  id: string;
  value: string;
  onChange: (value: string) => void;
  disabled?: boolean;
  className?: string;
  'aria-invalid'?: boolean;
}

export function DateField({
  id,
  value,
  onChange,
  disabled,
  className,
  'aria-invalid': invalid,
}: DateFieldProps) {
  const [open, setOpen] = useState(false);
  const selected = parseIsoDate(value);
  const shown = formatDateField(value);

  const pick = (date?: Date) => {
    onChange(date ? toIso(date) : '');
    setOpen(false);
  };

  return (
    <Popover className="block w-full" open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <button
          id={id}
          type="button"
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-haspopup="dialog"
          aria-expanded={open}
          className={cn(
            fieldClass,
            'flex w-full items-center justify-between gap-2 text-left font-mono tabular-nums',
            !shown && 'text-muted-foreground',
            className,
          )}
        >
          <span>{shown || 'mm / dd / yyyy'}</span>
          <CalendarIcon aria-hidden="true" className="size-4 shrink-0 text-muted-foreground" />
        </button>
      </PopoverTrigger>
      <PopoverContent align="start" className="w-auto overflow-visible p-0">
        <Calendar mode="single" selected={selected} onSelect={pick} defaultMonth={selected} />
        <div className="border-t border-border px-3 py-2">
          <Button type="button" variant="secondary" size="sm" onClick={() => pick(undefined)}>
            Clear
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
