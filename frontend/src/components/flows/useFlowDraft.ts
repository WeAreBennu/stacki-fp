// Flow draft state for the runner: answers and position, saved to the draft API on an interval.

import { useCallback, useEffect, useRef, useState } from 'react';
import type { FlowLoad } from '@/components/flows/useFlowLoad';
import { authFetch } from '@/lib/db/authFetch';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { resumePosition } from '@/lib/flows/navigation';
import { resolveFlow } from '@/lib/flows/resolveFlow';
import type { FlowAnswers, FlowPosition } from '@/lib/flows/types';

export function useFlowDraft(load: FlowLoad, autoSaveInterval = 30000) {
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

  const saveNow = useCallback(async () => {
    try {
      setSaving(true);
      setError(null);
      const response = await authFetch(`/api/forms/${load.formId}/draft`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: answersRef.current, position: positionRef.current, pins: load.pins }),
      });
      if (!response.ok) throw new Error('Failed to save draft');
      setLastSavedAt(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  }, [load.formId, load.pins]);

  useEffect(() => {
    if (!autoSaveInterval) return;
    const timer = setInterval(() => {
      void saveNow();
    }, autoSaveInterval);
    return () => clearInterval(timer);
  }, [autoSaveInterval, saveNow]);

  return { answers, setAnswers, position, setPosition, saving, lastSavedAt, error, saveNow };
}
