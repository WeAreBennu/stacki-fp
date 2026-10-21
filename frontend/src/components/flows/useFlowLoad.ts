// Loads the build sheet flow (modules, pins, saved answers and position) for the runner.

import { useEffect, useState } from 'react';
import { authFetch } from '@/lib/db/authFetch';
import type { FlowAnswers, FlowPosition, ModulePins, ModuleSchemas } from '@/lib/flows/types';

export type FlowLoad = {
  formId: string;
  name: string;
  modules: ModuleSchemas;
  pins: ModulePins;
  answers: FlowAnswers;
  position: FlowPosition | null;
};

export type FlowLoadState =
  | { state: 'loading' }
  | { state: 'error'; message: string }
  | { state: 'ready'; data: FlowLoad };

const FLOW_URL = '/api/flows/build-sheet';
const GENERIC_MESSAGE = 'Failed to load the build sheet';

async function loadFlow(): Promise<FlowLoadState> {
  try {
    const response = await authFetch(FLOW_URL);
    if (response.ok) {
      return { state: 'ready', data: (await response.json()) as FlowLoad };
    }
    if (response.status === 409) {
      const body = (await response.json()) as { error: string };
      return { state: 'error', message: body.error };
    }
  } catch {
    // Network failure or unreadable body: fall through to the generic message.
  }
  return { state: 'error', message: GENERIC_MESSAGE };
}

export function useFlowLoad(): FlowLoadState {
  const [result, setResult] = useState<FlowLoadState>({ state: 'loading' });

  useEffect(() => {
    let active = true;
    void loadFlow().then((next) => {
      if (active) setResult(next);
    });
    return () => {
      active = false;
    };
  }, []);

  return result;
}
