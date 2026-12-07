import { describe, expect, it, vi } from 'vitest';

vi.mock('@/lib/submissions/internalDataService', () => ({
  getInternalData: vi.fn(async () => ({ data: {}, version: 2 })),
}));

import { pdfRevisionOf } from '@/lib/pdf/stored/pdfRevisionOf';
import { getInternalData } from '@/lib/submissions/internalDataService';
import { SUBMISSION } from './fixtures';

describe('pdfRevisionOf', () => {
  it('reads only the sheet for the customer copy', async () => {
    expect(await pdfRevisionOf({} as any, SUBMISSION, 'customer')).toEqual({
      sheetVersion: 3,
      sheetUpdatedAt: '2026-12-07T10:00:00.000Z',
      internalVersion: null,
    });
    expect(getInternalData).not.toHaveBeenCalled();
  });

  it('adds the internal data version for the internal copy', async () => {
    const db = {};
    const revision = await pdfRevisionOf(db as any, SUBMISSION, 'internal');
    expect(revision.internalVersion).toBe(2);
    expect(getInternalData).toHaveBeenCalledWith(db, 'sheet-1');
  });
});
