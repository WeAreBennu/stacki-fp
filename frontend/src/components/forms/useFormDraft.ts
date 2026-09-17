// Draft persistence
// Tracks form data/step locally and autosaves to the draft API

import { useState, useEffect, useRef, useCallback } from 'react';
import { supabase } from '@/lib/db/supabase';
import type { FormDraft } from '@/lib/forms/types';

export function useFormDraft(formId: string, initialDraft?: FormDraft, autoSaveInterval = 30000) {
  const [formData, setFormData] = useState<Record<string, Record<string, any>>>(
    initialDraft?.data || {}
  );
  const [currentStep, setCurrentStep] = useState(initialDraft?.current_step || 0);
  const [saving, setSaving] = useState(false);
  const [lastSavedAt, setLastSavedAt] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const setFieldValue = (stepId: string, fieldId: string, value: any) => {
    setFormData(prev => ({
      ...prev,
      [stepId]: { ...prev[stepId], [fieldId]: value },
    }));
  };

  const dataRef = useRef(formData);
  const stepRef = useRef(currentStep);
  dataRef.current = formData;
  stepRef.current = currentStep;

  const saveNow = useCallback(async () => {
    try {
      setSaving(true);
      setError(null);

      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!session) {
        setError('You must be signed in to save a draft');
        return;
      }

      const response = await fetch(`/api/forms/${formId}/draft`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`,
        },
        body: JSON.stringify({ current_step: stepRef.current, data: dataRef.current }),
      });

      if (!response.ok) throw new Error('Failed to save draft');

      setLastSavedAt(new Date().toISOString());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save draft');
    } finally {
      setSaving(false);
    }
  }, [formId]);

  useEffect(() => {
    if (!autoSaveInterval) return;

    const timer = setInterval(() => {
      saveNow();
    }, autoSaveInterval);

    return () => clearInterval(timer);
  }, [autoSaveInterval, saveNow]);

  return {
    formData,
    setFieldValue,
    currentStep,
    setCurrentStep,
    saving,
    lastSavedAt,
    error,
    saveNow,
  };
}
