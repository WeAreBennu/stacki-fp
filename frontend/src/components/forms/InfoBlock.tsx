// An info block (#122): content only, between fields. Its label is the title
// and its help the body; showIf hides it like any field.
import { Info } from 'lucide-react';
import type { FormField } from '@/lib/forms/types';
import { HelpContent } from './HelpContent';

export function InfoBlock({ field }: { field: FormField }) {
  const titleId = `${field.id}-title`;
  return (
    <aside aria-labelledby={titleId} className="flex gap-3 rounded-md border border-border bg-muted p-3">
      <Info className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
      <div className="flex min-w-0 flex-col gap-1">
        <p id={titleId} className="text-sm font-semibold">{field.label}</p>
        {field.help && <HelpContent help={field.help} />}
      </div>
    </aside>
  );
}
