// Calls enterStep each time the runner moves to another section (Next, Back,
// an outline jump or a rule link), but not when the runner first opens.
import { useEffect, useRef } from 'react';
import type { PositionSection } from '@/lib/flows/types';
import { enterStep } from './stepEntry';

export function useStepEntry(section: PositionSection) {
  const container = useRef<HTMLDivElement>(null);
  const opened = useRef(false);

  useEffect(() => {
    if (!opened.current) {
      opened.current = true;
      return;
    }
    enterStep(container.current, window);
  }, [section]);

  return container;
}
