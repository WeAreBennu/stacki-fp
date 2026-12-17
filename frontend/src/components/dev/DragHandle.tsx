import type { ButtonHTMLAttributes, Ref } from 'react';
import { GripVertical } from 'lucide-react';
import { cn } from '@/lib/utils';

interface DragHandleProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  ref?: Ref<HTMLButtonElement>;
  label: string;
}

export function DragHandle({ ref, label, className, ...props }: DragHandleProps) {
  return (
    <button
      ref={ref}
      type="button"
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex size-8 shrink-0 touch-none cursor-grab items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:cursor-grabbing motion-reduce:transition-none max-sm:min-h-11 max-sm:min-w-11',
        className,
      )}
      {...props}
    >
      <GripVertical className="size-4" aria-hidden="true" />
    </button>
  );
}
