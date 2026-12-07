import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/submissions/internalDataService', () => ({
  getInternalData: vi.fn(async () => ({ data: { start: { qp: { a: 1 } } }, version: 1 })),
}));
vi.mock('@/lib/pdf/loadSubmissionSections', () => ({
  CLIENT_AUDIENCE: { kind: 'client' },
  loadSubmissionSections: vi.fn(async () => []),
}));
vi.mock('@/lib/pdf/reviewerEmail', () => ({ lookupReviewerEmail: vi.fn(async () => 'qp@example.com') }));
vi.mock('@/lib/pdf/brandAssets', () => ({ loadBrandAssets: vi.fn(async () => ({ logo: 'logo' })) }));
vi.mock('@/lib/pdf/renderSubmissionPdf', () => ({
  renderSubmissionPdf: vi.fn(async () => new Uint8Array([4])),
}));

import { renderSubmissionCopy } from '@/lib/pdf/stored/renderSubmissionCopy';
import { loadSubmissionSections } from '@/lib/pdf/loadSubmissionSections';
import { lookupReviewerEmail } from '@/lib/pdf/reviewerEmail';
import { renderSubmissionPdf } from '@/lib/pdf/renderSubmissionPdf';
import { getInternalData } from '@/lib/submissions/internalDataService';
import { SUBMISSION } from './fixtures';

describe('renderSubmissionCopy', () => {
  beforeEach(() => vi.clearAllMocks());

  it('renders the customer copy without internal fields or reviewer', async () => {
    expect(await renderSubmissionCopy({} as any, SUBMISSION, 'customer')).toEqual(new Uint8Array([4]));
    expect(loadSubmissionSections).toHaveBeenCalledWith(SUBMISSION, { kind: 'client' });
    expect(getInternalData).not.toHaveBeenCalled();
    expect(lookupReviewerEmail).not.toHaveBeenCalled();
    expect(renderSubmissionPdf).toHaveBeenCalledWith(expect.objectContaining({ copy: 'customer' }), { logo: 'logo' });
  });

  it('renders the internal copy with the internal values and the reviewer', async () => {
    const db = {};
    await renderSubmissionCopy(db as any, SUBMISSION, 'internal');
    expect(getInternalData).toHaveBeenCalledWith(db, 'sheet-1');
    expect(loadSubmissionSections).toHaveBeenCalledWith(SUBMISSION, {
      kind: 'staff',
      internal: { start: { qp: { a: 1 } } },
    });
    expect(lookupReviewerEmail).toHaveBeenCalledWith('reviewer-1');
    expect(renderSubmissionPdf).toHaveBeenCalledWith(
      expect.objectContaining({ copy: 'internal', reviewedByEmail: 'qp@example.com' }),
      expect.anything(),
    );
  });
});
