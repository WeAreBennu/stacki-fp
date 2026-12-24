import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const { signInWithOtp, createClient, captureException, error } = vi.hoisted(() => {
  const signInWithOtp = vi.fn();
  return { signInWithOtp, createClient: vi.fn(() => ({ auth: { signInWithOtp } })), captureException: vi.fn(), error: vi.fn() };
});
vi.mock('@supabase/supabase-js', () => ({ createClient }));
vi.mock('@sentry/astro', () => ({ captureException }));
vi.mock('@/lib/logging/logger', () => ({ logger: { error } }));

import { createSubmissionNoticeDeps } from '@/lib/notifications/createSubmissionNoticeDeps';

const single = vi.fn();
const eq = vi.fn(() => ({ single }));
const select = vi.fn(() => ({ eq }));
const from = vi.fn(() => ({ select }));
const deps = () => createSubmissionNoticeDeps({ from } as never, 'https://portal.example.com');

describe('createSubmissionNoticeDeps', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.stubEnv('SUBMISSION_NOTICE_RECIPIENTS', 'a@example.com,b@example.com');
  });
  afterEach(() => vi.unstubAllEnvs());

  it('reads the recipients from the environment', () => {
    expect(deps()).toMatchObject({ recipients: ['a@example.com', 'b@example.com'], siteUrl: 'https://portal.example.com' });
  });

  it("looks up the submission's reference by row id", async () => {
    single.mockResolvedValue({ data: { reference: 'BS-1' }, error: null });
    expect(await deps().findReference('row-id')).toBe('BS-1');
    expect(from).toHaveBeenCalledWith('build_sheets');
    expect(eq).toHaveBeenCalledWith('id', 'row-id');
  });

  it('throws when the lookup fails', async () => {
    single.mockResolvedValue({ data: null, error: { message: 'down' } });
    await expect(deps().findReference('row-id')).rejects.toThrow('Failed to look up the submission: down');
  });

  it('sends through Supabase Auth without ever creating an account', async () => {
    signInWithOtp.mockResolvedValue({ error: null });
    await deps().send('a@example.com', 'https://portal.example.com/x');
    expect(signInWithOtp).toHaveBeenCalledWith({
      email: 'a@example.com',
      options: { shouldCreateUser: false, emailRedirectTo: 'https://portal.example.com/x' },
    });
  });

  it.each([
    ['a rate limit', { status: 429, code: 'over_email_send_rate_limit' }, '429 over_email_send_rate_limit', false],
    ['an address outside the Supabase organization', { status: 400, code: 'email_address_not_authorized' }, '400 email_address_not_authorized', false],
    ['a server error', { status: 503 }, '503', true],
    ['an unreachable server', { status: 0 }, 'no response', true],
    ['an error without a status', {}, 'no response', true],
  ])('classifies %s', async (_name, refusal, detail, temporary) => {
    signInWithOtp.mockResolvedValue({ error: refusal });
    await expect(deps().send('a@example.com', 'https://x')).rejects.toMatchObject({
      message: `Submission notice refused: ${detail}`,
      temporary,
    });
  });

  it('waits', async () => {
    vi.useFakeTimers();
    const waited = deps().wait(1000);
    await vi.advanceTimersByTimeAsync(1000);
    await expect(waited).resolves.toBeUndefined();
    vi.useRealTimers();
  });

  it('logs failures and sends them to Sentry', () => {
    const failure = new Error('boom');
    deps().report(failure, { submissionId: 'row-id' });
    expect(error).toHaveBeenCalledWith('Submission notice failed', { submissionId: 'row-id', error: 'boom' });
    expect(captureException).toHaveBeenCalledWith(failure);
  });
});
