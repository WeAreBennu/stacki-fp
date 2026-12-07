// Field help behind an info icon. A popover, not a tooltip: it opens on hover
// for mouse users and on tap for touch users, who get no hover at all. The
// icon stays 16px; an invisible ::after widens the hit area to 44px.

import { Popover as PopoverPrimitive } from '@base-ui/react/popover';
import { Info } from 'lucide-react';

interface FieldHelpProps {
  label: string;
  text: string;
}

const trigger =
  'relative inline-flex size-4 items-center justify-center rounded-full text-muted-foreground transition-colors duration-150 after:absolute after:-inset-3.5 after:content-[""] hover:text-foreground';

const popup =
  'z-50 max-w-xs rounded-md bg-foreground px-3 py-1.5 text-xs text-background data-open:animate-in data-open:fade-in-0 data-closed:animate-out data-closed:fade-out-0';

export function FieldHelp({ label, text }: FieldHelpProps) {
  return (
    <PopoverPrimitive.Root>
      <PopoverPrimitive.Trigger openOnHover delay={0} aria-label={`Help for ${label}`} className={trigger}>
        <Info className="size-4" aria-hidden="true" />
      </PopoverPrimitive.Trigger>
      <PopoverPrimitive.Portal>
        <PopoverPrimitive.Positioner side="top" sideOffset={4} className="isolate z-50">
          <PopoverPrimitive.Popup className={popup}>
            <p>{text}</p>
          </PopoverPrimitive.Popup>
        </PopoverPrimitive.Positioner>
      </PopoverPrimitive.Portal>
    </PopoverPrimitive.Root>
  );
}
