// Flow draft state for the runner: answers and position, saved through the page's
// FlowBackend on an interval.

import { useCallback, useEffect, useRef, useState } from 'react';
import { useFlowBackend, type FlowLoad } from '@/components/flows/flowBackend';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { resumePosition } from '@/lib/flows/navigation';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type { FlowAnswers, FlowPosition } from '@/lib/flows/types';

export function useFlowDraft(load: FlowLoad, autoSaveInterval = 30000) {
  const backend = useFlowBackend();
  const [answers, setAnswers] = useState<FlowAnswers>(load.answers);
  const [position, setPosition] = useState<FlowPosition>(() =>
    resumePosition(resolveFlow(BUILD_SHEET_FLOW, load.modules, load.answers), load.answers, load.position),
  );
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const answersRef = useRef(answers);
  const positionRef = useRef(position);
  answersRef.current = answers;
  positionRef.current = position;

  // Resolves true once the draft is stored, false when the save failed.
  const saveNow = useCallback(async (): Promise<boolean> => {
    try {
      setSaving(true);
      setError(null);
      await backend.saveDraft(load.formId, {
        data: answersRef.current,
        position: positionRef.current,
        pins: load.pins,
      });
      setLastSavedAt(new Date().toISOString());
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft');
      return false;
    } finally {
      setSaving(false);
    }
  }, [backend, load.formId, load.pins]);

  useEffect(() => {
    if (!autoSaveInterval) return;
    const timer = setInterval(() => {
      void saveNow();
    }, autoSaveInterval);
    return () => clearInterval(timer);
  }, [autoSaveInterval, saveNow]);

  return { answers, setAnswers, position, setPosition, saving, lastSavedAt, error, saveNow };
}
