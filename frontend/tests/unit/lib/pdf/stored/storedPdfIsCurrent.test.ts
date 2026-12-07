import { describe, expect, it } from 'vitest';
import { storedPdfIsCurrent } from '@/lib/pdf/stored';
import { storedRecord } from './fixtures';

const current = { sheetVersion: 3, sheetUpdatedAt: '2026-12-07T10:00:00.000Z', internalVersion: null };

describe('storedPdfIsCurrent', () => {
  it('is false when nothing is stored', () => {
    expect(storedPdfIsCurrent(null, current)).toBe(false);
  });

  it('is true when the stored revision matches, whatever the timestamp format', () => {
    const stored = storedRecord({ revision: { ...current, sheetUpdatedAt: '2026-12-07T10:00:00+00:00' } });
    expect(storedPdfIsCurrent(stored, current)).toBe(true);
  });

  it('is false after a staff edit bumped the sheet version', () => {
    expect(storedPdfIsCurrent(storedRecord(), { ...current, sheetVersion: 4 })).toBe(false);
  });

  it('is false after a change that kept the version but moved updated_at', () => {
    expect(storedPdfIsCurrent(storedRecord(), { ...current, sheetUpdatedAt: '2026-12-08T00:00:00Z' })).toBe(false);
  });

  it('is false when the internal data moved on', () => {
    const stored = storedRecord({ copy: 'internal', revision: { ...current, internalVersion: 0 } });
    expect(storedPdfIsCurrent(stored, { ...current, internalVersion: 1 })).toBe(false);
    expect(storedPdfIsCurrent(stored, { ...current, internalVersion: 0 })).toBe(true);
  });
});
