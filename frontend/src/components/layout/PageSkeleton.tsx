// Placeholder bars for a page whose data has not arrived. The label is
// read by screen readers and stays the string tests and e2e already wait on.

import { cn } from '@/lib/utils';

function Bar({ className }: { className: string }) {
  return <div className={cn('animate-pulse rounded-md bg-muted motion-reduce:animate-none', className)} />;
}

export function PageSkeleton({
  label,
  kind = 'table',
  heading = false,
}: {
  label: string;
  kind?: 'dashboard' | 'table' | 'cards';
  heading?: boolean;
}) {
  return (
    <div role="status" aria-busy="true" data-page-skeleton className="space-y-8">
      <span className="sr-only">{label}</span>
      {heading && (
        <div className="space-y-2 border-b-2 border-border-strong pb-4">
          <Bar className="h-3 w-32" />
          <Bar className="h-8 w-56" />
        </div>
      )}
      {kind === 'dashboard' && (
        <>
          <div className="grid grid-cols-2 gap-px sm:grid-cols-5">
            {Array.from({ length: 5 }, (_, i) => <Bar key={i} className="h-20" />)}
          </div>
          <Bar className="h-40" />
        </>
      )}
      {kind === 'table' && (
        <div className="space-y-2">
          {Array.from({ length: 8 }, (_, i) => <Bar key={i} className="h-10" />)}
        </div>
      )}
      {kind === 'cards' && (
        <div className="grid gap-4 sm:grid-cols-2">
          {Array.from({ length: 4 }, (_, i) => <Bar key={i} className="h-28" />)}
        </div>
      )}
    </div>
  );
}
