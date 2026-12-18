import { GripVertical } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { eyebrow } from '@/components/ui/traveler';
import type { FormStep } from '@/lib/forms/types';
import { describeDragItem } from './builderDnd';

interface BuilderDragOverlayProps {
  steps: readonly FormStep[];
  activeId: string;
}

export function BuilderDragOverlay({ steps, activeId }: BuilderDragOverlayProps) {
  const item = describeDragItem(steps, activeId);
  if (!item) return null;

  return (
    <Card className="cursor-grabbing border-primary bg-card shadow-md ring-2 ring-primary/30">
      <CardContent className="flex items-center gap-3 p-3">
        <GripVertical className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
        <div className="min-w-0">
          <p className={eyebrow}>{item.eyebrow}</p>
          <p className="truncate text-sm font-semibold text-foreground">{item.title}</p>
        </div>
      </CardContent>
    </Card>
  );
}
