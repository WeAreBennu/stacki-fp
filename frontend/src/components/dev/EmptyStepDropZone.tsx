import { useDroppable } from '@dnd-kit/core';
import { cn } from '@/lib/utils';
import { stepDropId } from '@/lib/forms/reorder';

interface EmptyStepDropZoneProps {
  stepId: string;
}

export function EmptyStepDropZone({ stepId }: EmptyStepDropZoneProps) {
  const { isOver, setNodeRef } = useDroppable({ id: stepDropId(stepId) });

  return (
    <div
      ref={setNodeRef}
      className={cn(
        'rounded-lg border border-dashed p-6 text-center text-sm transition-colors motion-reduce:transition-none',
        isOver ? 'border-primary bg-accent text-foreground' : 'border-input text-muted-foreground',
      )}
    >
      No fields yet. Add a field or drag one here to start.
    </div>
  );
}
