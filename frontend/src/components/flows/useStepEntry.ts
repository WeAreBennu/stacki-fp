// Calls enterStep each time the runner moves to another section (Next, Back,
// an outline jump or a rule link), or focusStepField when jumping to a
// specific field, but not when the runner first opens.
import { useEffect, useRef } from 'react';
import type { PositionSection } from '@/lib/flows/types';
import { enterStep, focusStepField } from './stepEntry';

export interface FieldFocusRequest {
  id: string;
  nonce: number;
}

export function useStepEntry(
  section: PositionSection,
  focusField?: FieldFocusRequest | null,
  onFocused?: () => void,
) {
  const container = useRef<HTMLDivElement>(null);
  const prevSection = useRef(section);
  const prevNonce = useRef<number | undefined>(undefined);

  useEffect(() => {
    if (focusField && focusField.nonce !== prevNonce.current) {
      prevNonce.current = focusField.nonce;
      prevSection.current = section;
      if (!focusStepField(container.current, focusField.id, window)) {
        enterStep(container.current, window);
      }
      onFocused?.();
      return;
    }
    if (section !== prevSection.current) {
      prevSection.current = section;
      enterStep(container.current, window);
    }
  }, [section, focusField?.nonce]);

  return container;
}
