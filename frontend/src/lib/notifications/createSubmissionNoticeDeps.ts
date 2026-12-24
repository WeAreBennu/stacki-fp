// The I/O behind ./submissionNotice.ts. Supabase Auth only sends account
// emails, so a notice is a magic-link request whose redirect is the notice
// URL: supabase/templates/magic_link.html then prints the notice and leaves
// the sign-in token out. Each recipient needs a portal account, and without
// custom SMTP must also be a member of the Supabase organization.

import * as Sentry from '@sentry/astro';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { getEnvVar } from '@/lib/env/validate';
import { logger } from '@/lib/logging/logger';
import { NoticeRefusedError } from './NoticeRefusedError';
import { parseRecipients, type SubmissionNoticeDeps } from './submissionNotice';

function refusal({ status, code }: { status?: number; code?: string }): NoticeRefusedError {
  const detail = [status, code].filter(Boolean).join(' ') || 'no response';
  return new NoticeRefusedError(detail, !status || status >= 500);
}

async function sendNotice(email: string, noticeUrl: string): Promise<void> {
  const client = createClient(import.meta.env.PUBLIC_SUPABASE_URL, import.meta.env.PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { shouldCreateUser: false, emailRedirectTo: noticeUrl },
  });
  if (error) throw refusal(error);
}

function reportNoticeFailure(error: unknown, context: Record<string, unknown>): void {
  logger.error('Submission notice failed', { ...context, error: (error as Error).message });
  Sentry.captureException(error);
}

export function createSubmissionNoticeDeps(supabase: SupabaseClient, siteUrl: string): SubmissionNoticeDeps {
  return {
    recipients: parseRecipients(getEnvVar('SUBMISSION_NOTICE_RECIPIENTS')),
    siteUrl,
    findReference: async (submissionId) => {
      const { data, error } = await supabase.from('build_sheets').select('reference').eq('id', submissionId).single();
      if (error) throw new Error(`Failed to look up the submission: ${error.message}`);
      return data.reference;
    },
    send: sendNotice,
    wait: (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
    report: reportNoticeFailure,
  };
}
