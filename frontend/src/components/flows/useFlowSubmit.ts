// Submit for the build sheet runner: validates the whole order, then jumps to the page of
// the first problem or sends the answers through the page's FlowBackend.
import { useState } from 'react';
import { useFlowBackend, type FlowLoad } from '@/components/flows/flowBackend';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { firstPageWithErrors, type FlowPage } from '@/lib/flows/pages';
import { firstPageWithPendingLink } from '@/lib/flows/pageSteps';
import type { FlowAnswers, FlowPosition } from '@/lib/flows/types';
import { validateFlowSubmission } from '@/lib/flows/validateFlowSubmission';

export interface SubmitNotice {
  tone: 'error';
  text: string;
}

const FALLBACK = 'Failed to submit the build sheet';
const ATTENTION = 'Some sections need attention.';
const CONFIRM_LINKS = 'Confirm the values carried over from earlier sections.';

interface SubmitArgs {
  load: FlowLoad;
  answers: FlowAnswers;
  pages: FlowPage[];
  setPosition(next: FlowPosition): void;
  onSubmitted(): void;
  // Runs once the order passed the checks, just before it is sent; an error
  // text stops the submit (the account save-back, #125).
  beforeSend(): Promise<string | null>;
}

export function useFlowSubmit({ load, answers, pages, setPosition, onSubmitted, beforeSend }: SubmitArgs) {
  const backend = useFlowBackend();
  const [submitAttempted, setSubmitAttempted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<SubmitNotice | null>(null);

  const submit = async () => {
    setSubmitAttempted(true);
    const pending = firstPageWithPendingLink(pages, answers, load.formId);
    if (pending) {
      setPosition({ section: pending.key, step: 0 });
      setNotice({ tone: 'error', text: CONFIRM_LINKS });
      return;
    }
    const result = validateFlowSubmission(BUILD_SHEET_FLOW, load.modules, answers);
    if (!result.valid) {
      const target = firstPageWithErrors(pages, result.blockingErrors);
      if (target) setPosition({ section: target, step: 0 });
      setNotice({ tone: 'error', text: ATTENTION });
      return;
    }
    setSubmitting(true);
    setNotice(null);
    try {
      const refused = await beforeSend();
      if (refused) return setNotice({ tone: 'error', text: refused });
      const result = await backend.submit(load.formId, { data: answers, pins: load.pins });
      if (result.ok) {
        onSubmitted();
      } else {
        setNotice({ tone: 'error', text: result.error || FALLBACK });
      }
    } catch {
      setNotice({ tone: 'error', text: FALLBACK });
    } finally {
      setSubmitting(false);
    }
  };

  return { submit, submitting, notice, submitAttempted };
}
