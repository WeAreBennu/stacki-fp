// The note under a linked field (#120): where its value comes from, or, when
// the source now gives a different value than the one typed, a prompt to use it.
import { Link2 } from 'lucide-react';
import type { LinkState } from '@/lib/forms/linkedFields';
import { formatValue } from '@/lib/forms/formatValue';

interface LinkNoteProps {
  id: string;
  source: string;
  state: Exclude<LinkState, { kind: 'none' }>;
  onConfirm: () => void;
  onOpenSource?: () => void;
}

const linkButton =
  'min-h-11 rounded-sm text-foreground underline underline-offset-4 hover:no-underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:min-h-0';

export function LinkNote({ id, source, state, onConfirm, onOpenSource }: LinkNoteProps) {
  return (
    <div id={id} aria-live="polite" className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted-foreground">
      <Link2 className="size-4 shrink-0" aria-hidden="true" />
      {state.kind === 'linked' ? (
        <span>From {source}</span>
      ) : (
        <>
          <span className="font-semibold text-warning">
            {source} now gives {formatValue(state.value)}. You entered {formatValue(state.previous)}.
          </span>
          <button type="button" onClick={onConfirm} className={linkButton}>
            Use {formatValue(state.value)}
          </button>
        </>
      )}
      {onOpenSource && (
        <button type="button" onClick={onOpenSource} className={linkButton}>
          Open {source}
        </button>
      )}
    </div>
  );
}
