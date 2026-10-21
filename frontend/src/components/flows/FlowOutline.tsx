// Section outline for the build sheet: inline on wide screens, a drawer dialog below md.
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import type { PositionSection, SectionPath } from '@/lib/flows/types';
import { OutlineList, type OutlineItem } from './OutlineList';

export type { OutlineItem } from './OutlineList';

interface FlowOutlineProps {
  items: OutlineItem[];
  current: PositionSection;
  canJump: boolean;
  onJump(path: SectionPath): void;
}

const DRAWER_CLASSES =
  'left-0 top-0 h-full max-w-xs translate-x-0 translate-y-0 rounded-none overflow-y-auto sm:max-w-xs';

export function FlowOutline({ items, current, canJump, onJump }: FlowOutlineProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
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
      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent className={DRAWER_CLASSES} showCloseButton={false}>
          <DialogHeader>
            <DialogTitle>Sections</DialogTitle>
          </DialogHeader>
          <nav aria-label="Sections">
            <OutlineList {...list} />
          </nav>
        </DialogContent>
      </Dialog>
    </>
  );
}
