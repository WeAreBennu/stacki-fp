import type { ReactNode } from 'react';
import { useSortable } from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { cn } from '@/lib/utils';
import { DragHandle } from './DragHandle';

interface SortableItemProps {
  id: string;
  handleLabel: string;
  highlightOnOver?: boolean;
  children: (handle: ReactNode) => ReactNode;
}

export function SortableItem({ id, handleLabel, highlightOnOver = false, children }: SortableItemProps) {
  const { active, attributes, isDragging, isOver, listeners, setActivatorNodeRef, setNodeRef, transform, transition } =
    useSortable({ id });

  const style = {
    transform: CSS.Translate.toString(transform),
    transition,
  };

  const showOverRing = highlightOnOver && isOver && active !== null && String(active.id) !== id;

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        'motion-reduce:transition-none!',
        isDragging && 'relative z-10 opacity-50',
        showOverRing && 'rounded-lg ring-2 ring-primary/40',
      )}
    >
      {children(<DragHandle ref={setActivatorNodeRef} label={handleLabel} {...attributes} {...listeners} />)}
    </div>
  );
}
