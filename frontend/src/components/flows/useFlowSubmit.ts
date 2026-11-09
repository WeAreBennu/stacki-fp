// Submit for the build sheet runner: validates the whole order, then jumps to the page of
// the first problem or posts the answers to the submit API.
import { useState } from 'react';
import type { FlowLoad } from '@/components/flows/useFlowLoad';
import { authFetch } from '@/lib/db/authFetch';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { firstPageWithErrors, type FlowPage } from '@/lib/flows/pages';
import type { FlowAnswers, FlowPosition } from '@/lib/flows/types';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';

export interface SubmitNotice {
  tone: 'error';
  text: string;
}

const FALLBACK = 'Failed to submit the build sheet';
const ATTENTION = 'Some sections need attention.';

interface SubmitArgs {
  load: FlowLoad;
  answers: FlowAnswers;
  pages: FlowPage[];
  setPosition(next: FlowPosition): void;
  onSubmitted(): void;
}

export function useFlowSubmit({ load, answers, pages, setPosition, onSubmitted }: SubmitArgs) {
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<SubmitNotice | null>(null);

  const submit = async () => {
    setSubmitAttempted(true);
    const result = validateFlowSubmission(BUILD_SHEET_FLOW, load.modules, answers);
    if (!result.valid) {
      const target = firstPageWithErrors(pages, result.errors);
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
        onSubmitted();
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
