// Field or step help (#122): parsed text (paragraphs, lists, links) and an
// optional image with its alt text. Built from React elements, never raw HTML.
import { parseHelp, type HelpInline } from '@/lib/forms/helpMarkup';
import type { FieldHelp } from '@/lib/forms/types';
import { cn } from '@/lib/utils';

function Inline({ parts }: { parts: HelpInline[] }) {
  return (
    <>
      {parts.map((part, i) =>
        part.kind === 'link' ? (
          <a key={i} href={part.href} target="_blank" rel="noopener noreferrer" className="font-medium text-primary underline underline-offset-2">
            {part.text}
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        ) : (
          <span key={i}>{part.text}</span>
        ),
      )}
    </>
  );
}

export function HelpContent({ help, className }: { help: FieldHelp; className?: string }) {
  const blocks = parseHelp(help.text ?? '');
  return (
    <div className={cn('flex flex-col gap-2 text-sm text-foreground', className)}>
      {blocks.map((block, i) =>
        block.kind === 'paragraph' ? (
          <p key={i}><Inline parts={block.inline} /></p>
        ) : (
          <ul key={i} className="list-disc pl-5">
            {block.items.map((item, j) => <li key={j}><Inline parts={item} /></li>)}
          </ul>
        ),
      )}
      {help.image && <img src={help.image.src} alt={help.image.alt} className="h-auto max-w-full rounded-md border border-border" />}
    </div>
  );
}
