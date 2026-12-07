import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/pdf/stored/pdfRevisionOf', () => ({ pdfRevisionOf: vi.fn(async () => 'revision') }));
vi.mock('@/lib/pdf/stored/renderSubmissionCopy', () => ({ renderSubmissionCopy: vi.fn(async () => 'bytes') }));
vi.mock('@/lib/logging/logger', () => ({ logger: { error: vi.fn() } }));
vi.mock('@sentry/astro', () => ({ captureException: vi.fn() }));

import { createSubmissionPdfDeps } from '@/lib/pdf/stored';
import { pdfRevisionOf } from '@/lib/pdf/stored/pdfRevisionOf';
import { renderSubmissionCopy } from '@/lib/pdf/stored/renderSubmissionCopy';
import { reportPdfFailure } from '@/lib/pdf/stored/reportPdfFailure';
import { logger } from '@/lib/logging/logger';
import * as Sentry from '@sentry/astro';
import { SUBMISSION } from './fixtures';

describe('createSubmissionPdfDeps', () => {
  it('binds the revision and renderer to the given client', async () => {
    const db = { storage: { from: vi.fn() } };
    const deps = createSubmissionPdfDeps(db as any);

    expect(await deps.revisionOf(SUBMISSION, 'internal')).toBe('revision');
    expect(pdfRevisionOf).toHaveBeenCalledWith(db, SUBMISSION, 'internal');
    expect(await deps.render(SUBMISSION, 'customer')).toBe('bytes');
    expect(renderSubmissionCopy).toHaveBeenCalledWith(db, SUBMISSION, 'customer');
    expect(deps.now()).toBeInstanceOf(Date);
    expect(deps.report).toBe(reportPdfFailure);
    expect(typeof deps.store.find).toBe('function');
  });
});

describe('reportPdfFailure', () => {
  it('logs the step and ids and sends the error to Sentry', () => {
    const error = new Error('bucket down');
    reportPdfFailure(error, { submissionId: 'sheet-1', step: 'store PDF' });
    expect(logger.error).toHaveBeenCalledWith('Submission PDF step failed', {
      submissionId: 'sheet-1',
      step: 'store PDF',
      error: 'bucket down',
    });
    expect(Sentry.captureException).toHaveBeenCalledWith(error);
  });

  it('logs a non-Error value as text', () => {
    reportPdfFailure('odd', {});
    expect(logger.error).toHaveBeenLastCalledWith('Submission PDF step failed', { error: 'odd' });
  });
});
