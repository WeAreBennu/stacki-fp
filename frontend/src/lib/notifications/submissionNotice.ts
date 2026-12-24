// Tells the QP team by email that a build sheet was submitted (#12). The
// email carries the reference and a link, never form values. The I/O is in
// ./createSubmissionNoticeDeps.ts.

import { NoticeRefusedError } from './NoticeRefusedError';

// The wait before each further attempt, so three attempts in all.
const RETRY_WAITS_MS = [1000, 2000];

export interface SubmissionNoticeDeps {
  recipients: readonly string[];
  siteUrl: string;
  findReference: (submissionId: string) => Promise<string>;
  // Throws NoticeRefusedError when the mailer does not take the email.
  send: (email: string, noticeUrl: string) => Promise<void>;
  wait: (ms: number) => Promise<void>;
  report: (error: unknown, context: Record<string, unknown>) => void;
}

export function parseRecipients(list: string): string[] {
  const addresses = list.split(',').map((address) => address.trim().toLowerCase());
  return [...new Set(addresses.filter(Boolean))];
}

// supabase/templates/magic_link.html recognises a notice by this exact URL
// and reads the reference off its end: change both together.
export function submissionNoticeUrl(siteUrl: string, reference: string): string {
  const url = new URL('/admin/submissions', siteUrl);
  url.search = new URLSearchParams({ status: 'submitted', reference }).toString();
  return url.toString();
}

async function sendWithRetry(send: () => Promise<void>, wait: SubmissionNoticeDeps['wait']): Promise<void> {
  for (const ms of RETRY_WAITS_MS) {
    try {
      return await send();
    } catch (error) {
      if (!(error instanceof NoticeRefusedError && error.temporary)) throw error;
      await wait(ms);
    }
  }
  return send();
}

// Never throws: the submission is already saved, so failures are reported.
export async function notifySubmission(deps: SubmissionNoticeDeps, submissionId: string): Promise<void> {
  const { recipients } = deps;
  try {
    if (recipients.length === 0) throw new Error('SUBMISSION_NOTICE_RECIPIENTS is not set');
    const noticeUrl = submissionNoticeUrl(deps.siteUrl, await deps.findReference(submissionId));
    for (const [index, email] of recipients.entries()) {
      await sendWithRetry(() => deps.send(email, noticeUrl), deps.wait).catch((error) =>
        deps.report(error, { submissionId, recipient: `${index + 1} of ${recipients.length}` }),
      );
    }
  } catch (error) {
    deps.report(error, { submissionId });
  }
}
