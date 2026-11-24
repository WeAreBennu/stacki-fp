// Pure helpers for ITAR status on a build sheet order.
import type { FlowAnswers, FlowScope } from './types';

export const ITAR_UPLOADS_DISABLED_MESSAGE =
  'File uploads are disabled for ITAR builds. Send ITAR files to QP separately, outside this portal.';

export function isItarOrder(
  source: Pick<FlowAnswers, 'start'> | Pick<FlowScope, 'start'> | undefined,
): boolean {
  return source?.start?.order?.itar === 'yes';
}

export function withItarAnswer(
  answers: FlowAnswers,
  value: 'yes' | 'no' | undefined,
): FlowAnswers {
  const order = { ...(answers.start.order ?? {}) };
  if (value === undefined) {
    delete order.itar;
  } else {
    order.itar = value;
  }
  return {
    ...answers,
    start: { ...answers.start, order },
  };
}
