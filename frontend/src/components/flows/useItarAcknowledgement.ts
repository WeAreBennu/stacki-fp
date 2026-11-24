// Tracks ITAR acknowledgement for the build sheet runner.
// Selecting Yes opens the acknowledgement dialog; resuming an ITAR draft
// starts already acknowledged with no pop-up.

import { createElement, useCallback, useState, type Dispatch, type SetStateAction } from 'react';
import { ItarAcknowledgeDialog } from '@/components/flows/ItarAcknowledgeDialog';
import { isItarOrder, withItarAnswer } from '@/lib/flows/itar';
import type { FlowAnswers } from '@/lib/flows/types';

export function useItarAcknowledgement(
  initialAnswers: FlowAnswers,
  answers: FlowAnswers,
  setAnswers: Dispatch<SetStateAction<FlowAnswers>>,
) {
  const [acknowledged, setAcknowledged] = useState(() => isItarOrder(initialAnswers));
  const [pending, setPending] = useState(false);

  const onAnswersChange = useCallback(
    (next: FlowAnswers) => {
      const wasItar = isItarOrder(answers);
      const nowItar = isItarOrder(next);
      setAnswers(next);
      if (!wasItar && nowItar) {
        setAcknowledged(false);
        setPending(true);
      } else if (wasItar && !nowItar) {
        setAcknowledged(false);
        setPending(false);
      }
    },
    [answers, setAnswers],
  );

  const onAcknowledge = useCallback(() => {
    setAcknowledged(true);
    setPending(false);
  }, []);

  const onCancel = useCallback(() => {
    setAnswers((prev) => withItarAnswer(prev, 'no'));
    setAcknowledged(false);
    setPending(false);
  }, [setAnswers]);

  const onDismiss = useCallback(() => {
    setAnswers((prev) => withItarAnswer(prev, undefined));
    setAcknowledged(false);
    setPending(false);
  }, [setAnswers]);

  const dialog = createElement(ItarAcknowledgeDialog, {
    open: pending,
    onAcknowledge,
    onCancel,
    onDismiss,
  });

  return {
    acknowledged: isItarOrder(answers) && acknowledged,
    onAnswersChange,
    dialog,
  };
}
