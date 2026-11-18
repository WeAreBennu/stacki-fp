// Loads the build sheet flow (modules, pins, saved answers and position) for the runner,
// from whichever FlowBackend the page provides.

import { useEffect, useState } from 'react';
import { useFlowBackend, type FlowLoadState } from './flowBackend';

export type { FlowLoad, FlowLoadState } from './flowBackend';

export function useFlowLoad(): FlowLoadState {
  const backend = useFlowBackend();
  const [result, setResult] = useState<FlowLoadState>({ state: 'loading' });

  useEffect(() => {
    let active = true;
    void backend.load().then((next) => {
      if (active) setResult(next);
    });
    return () => {
      active = false;
    };
  }, [backend]);

  return result;
}
