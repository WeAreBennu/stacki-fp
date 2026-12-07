// A field's rich help behind a button (#122): keyboard and screen reader
// friendly (aria-expanded, aria-controls), never hover-only.
import { useState } from 'react';
import { CircleHelp } from 'lucide-react';
import type { FieldHelp } from '@/lib/forms/types';
import { HelpContent } from './HelpContent';

interface HelpDisclosureProps {
  id: string;
  label: string;
  help: FieldHelp;
}

export function HelpDisclosure({ id, label, help }: HelpDisclosureProps) {
  const [open, setOpen] = useState(false);
  const panelId = `${id}-help`;
  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen(!open)}
        className="inline-flex min-h-6 max-sm:min-h-11 w-fit items-center gap-1 rounded-sm text-xs font-medium text-primary underline-offset-2 hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
      >
        <CircleHelp className="size-4" aria-hidden="true" />
        {open ? 'Hide help' : 'Help'}
        <span className="sr-only"> for {label}</span>
      </button>
      <div id={panelId} hidden={!open} className="rounded-md bg-muted p-3">
        <HelpContent help={help} />
      </div>
    </div>
  );
}
