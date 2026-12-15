// Section outline for the build sheet: inline on wide screens, a drawer dialog below md.
import { useState } from 'react';
import { PanelLeft } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import type { PositionSection, SectionPath } from '@/lib/flows/types';
import { OutlineList, type OutlineItem } from './OutlineList';
import { SalesRepContact } from './SalesRepContact';

export type { OutlineItem } from './OutlineList';

interface FlowOutlineProps {
  items: OutlineItem[];
  current: PositionSection;
  canJump: boolean;
  onJump(path: SectionPath): void;
}

const DRAWER_CLASSES =
  'left-0 top-0 h-full max-w-xs translate-x-0 translate-y-0 overflow-y-auto rounded-none bg-popover shadow-lg sm:max-w-xs';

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
        className="self-start md:hidden"
        aria-expanded={drawerOpen}
        onClick={() => setDrawerOpen((open) => !open)}
      >
        <PanelLeft aria-hidden="true" />
        Sections
      </Button>
      <div className="hidden w-56 md:block">
        <nav aria-label="Build sheet sections">
          <OutlineList {...list} />
        </nav>
        <SalesRepContact />
      </div>
      <Dialog open={drawerOpen} onOpenChange={setDrawerOpen}>
        <DialogContent className={DRAWER_CLASSES} showCloseButton={false}>
          <DialogHeader>
            <p className={eyebrow}>Build sheet</p>
            <DialogTitle>Sections</DialogTitle>
          </DialogHeader>
          <nav aria-label="Sections">
            <OutlineList {...list} />
          </nav>
          <SalesRepContact />
        </DialogContent>
      </Dialog>
    </>
  );
}
