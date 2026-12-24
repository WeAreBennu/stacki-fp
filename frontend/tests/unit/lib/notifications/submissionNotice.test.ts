import { describe, it, expect, vi } from 'vitest';
import { notifySubmission, parseRecipients, submissionNoticeUrl, type SubmissionNoticeDeps } from '@/lib/notifications/submissionNotice';
import { NoticeRefusedError } from '@/lib/notifications/NoticeRefusedError';

const NOTICE_URL = 'https://portal.example.com/admin/submissions?status=submitted&reference=BS-1234ABCD';
const outage = () => new NoticeRefusedError('503', true);
const rateLimited = () => new NoticeRefusedError('429 over_email_send_rate_limit', false);

function setup(overrides: Partial<SubmissionNoticeDeps> = {}) {
  return {
    recipients: ['sales@example.com'],
    siteUrl: 'https://portal.example.com',
    findReference: vi.fn(async () => 'BS-1234ABCD'),
    send: vi.fn(async () => undefined),
    wait: vi.fn(async () => undefined),
    report: vi.fn(),
    ...overrides,
  };
}

describe('parseRecipients', () => {
  it('splits on commas, trims, lowercases and drops blanks and repeats', () => {
    expect(parseRecipients(' Sales@Example.com, ops@example.com,,sales@example.com ')).toEqual(['sales@example.com', 'ops@example.com']);
  });

  it('is empty when nothing is configured', () => {
    expect(parseRecipients('')).toEqual([]);
  });
});

describe('submissionNoticeUrl', () => {
  it('opens the submitted queue and carries the reference', () => {
    expect(submissionNoticeUrl('https://portal.example.com/', 'BS-1234ABCD')).toBe(NOTICE_URL);
  });
});

describe('notifySubmission', () => {
  it('emails every recipient the link to the new submission', async () => {
    const deps = setup({ recipients: ['a@example.com', 'b@example.com'] });
    await notifySubmission(deps, 'row-id');
    expect(deps.findReference).toHaveBeenCalledWith('row-id');
    expect(vi.mocked(deps.send).mock.calls).toEqual([['a@example.com', NOTICE_URL], ['b@example.com', NOTICE_URL]]);
    expect(deps.report).not.toHaveBeenCalled();
  });

  it('reports that no recipient is configured and sends nothing', async () => {
    const deps = setup({ recipients: [] });
    await notifySubmission(deps, 'row-id');
    expect(deps.send).not.toHaveBeenCalled();
    expect(deps.report).toHaveBeenCalledWith(new Error('SUBMISSION_NOTICE_RECIPIENTS is not set'), { submissionId: 'row-id' });
  });

  it('tries again after a temporary failure', async () => {
    const send = vi.fn().mockRejectedValueOnce(outage()).mockRejectedValueOnce(outage()).mockResolvedValueOnce(undefined);
    const deps = setup({ send });
    await notifySubmission(deps, 'row-id');
    expect(send).toHaveBeenCalledTimes(3);
    expect(vi.mocked(deps.wait).mock.calls).toEqual([[1000], [2000]]);
    expect(deps.report).not.toHaveBeenCalled();
  });

  it('gives up after three attempts and reports without the address', async () => {
    const deps = setup({ send: vi.fn(async () => { throw outage(); }) });
    await notifySubmission(deps, 'row-id');
    expect(deps.send).toHaveBeenCalledTimes(3);
    expect(deps.report).toHaveBeenCalledWith(outage(), { submissionId: 'row-id', recipient: '1 of 1' });
  });

  it('does not retry a rate limit, and still tries the next recipient', async () => {
    const send = vi.fn().mockRejectedValueOnce(rateLimited()).mockResolvedValueOnce(undefined);
    const deps = setup({ recipients: ['a@example.com', 'b@example.com'], send });
    await notifySubmission(deps, 'row-id');
    expect(send).toHaveBeenCalledTimes(2);
    expect(deps.wait).not.toHaveBeenCalled();
    expect(deps.report).toHaveBeenCalledWith(rateLimited(), { submissionId: 'row-id', recipient: '1 of 2' });
  });

  it('reports a failed reference lookup instead of throwing', async () => {
    const deps = setup({ findReference: vi.fn(async () => { throw new Error('down'); }) });
    await notifySubmission(deps, 'row-id');
    expect(deps.send).not.toHaveBeenCalled();
    expect(deps.report).toHaveBeenCalledWith(new Error('down'), { submissionId: 'row-id' });
  });
});
