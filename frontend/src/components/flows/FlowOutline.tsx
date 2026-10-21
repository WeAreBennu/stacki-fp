// Section outline for the build sheet: inline on wide screens, a drawer below md.
import { useId, useState } from 'react';
import { Button } from '@/components/ui/button';
import { SheetContent, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import type { PositionSection, SectionPath } from '@/lib/flows/types';
import { OutlineList, type OutlineItem } from './OutlineList';

export type { OutlineItem } from './OutlineList';

interface FlowOutlineProps {
  items: OutlineItem[];
  current: PositionSection;
  canJump: boolean;
  onJump(path: SectionPath): void;
}

export function FlowOutline({ items, current, canJump, onJump }: FlowOutlineProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const titleId = useId();
  const jump = (path: SectionPath) => {
    setDrawerOpen(false);
    onJump(path);
  };
  const list = { items, current, canJump, onJump: jump };

  return (
    <>
      <Button
        type="button"
        variant="outline"
        className="md:hidden"
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen((open) => !open)}
      >
        Sections
      </Button>
      <div className="hidden md:block">
        <nav aria-label="Build sheet sections">
          <OutlineList {...list} />
        </nav>
      </div>
      <SheetContent
        open={drawerOpen}
        setOpen={setDrawerOpen}
        side="left"
        role="dialog"
        aria-labelledby={titleId}
        className="overflow-y-auto"
      >
        <SheetHeader>
          <SheetTitle id={titleId}>Sections</SheetTitle>
        </SheetHeader>
        <nav aria-label="Sections">
          <OutlineList {...list} />
        </nav>
      </SheetContent>
    </>
  );
}
