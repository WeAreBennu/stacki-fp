// Submit for the build sheet runner: validates the whole order, then jumps to the first
// problem or posts the answers to the submit API.
import { useState } from 'react';
import type { FlowLoad } from '@/components/flows/useFlowLoad';
import { authFetch } from '@/lib/db/authFetch';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import type { FlowAnswers, FlowPosition, PositionSection } from '@/lib/flows/types';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';

export interface SubmitNotice {
  tone: 'success' | 'error';
  text: string;
}

const FALLBACK = 'Failed to submit the build sheet';
const ATTENTION = 'Some sections need attention.';
const SUCCESS = 'Build sheet submitted.';

interface SubmitArgs {
  load: FlowLoad;
  answers: FlowAnswers;
  order: PositionSection[];
  setPosition(next: FlowPosition): void;
}

export function useFlowSubmit({ load, answers, order, setPosition }: SubmitArgs) {
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<SubmitNotice | null>(null);

  const submit = async () => {
    setSubmitAttempted(true);
    const result = validateFlowSubmission(BUILD_SHEET_FLOW, load.modules, answers);
    if (!result.valid) {
      const target = order.find((path) => result.errors[path]);
      if (target) setPosition({ section: target, step: 0 });
      setNotice({ tone: 'error', text: ATTENTION });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      const response = await authFetch(`/api/forms/${load.formId}/submit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ data: answers, pins: load.pins }),
      });
      if (response.ok) {
        setNotice({ tone: 'success', text: SUCCESS });
      } else {
        const body = (await response.json()) as { error?: string };
        setNotice({ tone: 'error', text: body.error || FALLBACK });
      }
    } catch {
      setNotice({ tone: 'error', text: FALLBACK });
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, notice, submitAttempted };
}
