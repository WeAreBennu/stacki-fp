import { describe, expect, it, vi } from 'vitest';
import { createSubmissionPdfStore } from '@/lib/pdf/stored/submissionPdfStore';
import { rowFromRecord } from '@/lib/pdf/stored/storedPdfRow';
import { queryChain } from '../../flows/supabaseChain';
import { storedRecord } from './fixtures';

function fakeDb(options: { row?: unknown; rowError?: unknown; upsertError?: unknown } = {}) {
  const findChain = queryChain({ data: options.row ?? null, error: options.rowError ?? null });
  const upsertChain = queryChain({ error: options.upsertError ?? null });
  const bucket = {
    download: vi.fn(),
    upload: vi.fn().mockResolvedValue({ error: null }),
  };
  const db = {
    from: vi.fn((_table: string) => ({ ...findChain, upsert: upsertChain.upsert })),
    storage: { from: vi.fn(() => bucket) },
  };
  return { db, bucket, findChain, upsertChain };
}

describe('createSubmissionPdfStore', () => {
  it('finds the stored record of one copy', async () => {
    const { db, findChain } = fakeDb({ row: rowFromRecord(storedRecord()) });
    const store = createSubmissionPdfStore(db as any);

    expect(await store.find('sheet-1', 'customer')).toEqual(storedRecord());
    expect(db.from).toHaveBeenCalledWith('submission_pdfs');
    expect(findChain.eq).toHaveBeenCalledWith('build_sheet_id', 'sheet-1');
    expect(findChain.eq).toHaveBeenCalledWith('copy', 'customer');
  });

  it('returns null when no copy is stored and throws on a query error', async () => {
    expect(await createSubmissionPdfStore(fakeDb().db as any).find('sheet-1', 'customer')).toBeNull();
    const failing = fakeDb({ rowError: { message: 'boom' } }).db;
    await expect(createSubmissionPdfStore(failing as any).find('sheet-1', 'customer')).rejects.toThrow('boom');
  });

  it('downloads a stored file from the private bucket', async () => {
    const { db, bucket } = fakeDb();
    bucket.download.mockResolvedValue({ data: new Blob([new Uint8Array([7, 8])]), error: null });

    expect(await createSubmissionPdfStore(db as any).download('sheet-1/customer.pdf')).toEqual(new Uint8Array([7, 8]));
    expect(db.storage.from).toHaveBeenCalledWith('submission-pdfs');
  });

  it('throws when the file cannot be downloaded', async () => {
    const { db, bucket } = fakeDb();
    const store = createSubmissionPdfStore(db as any);
    bucket.download.mockResolvedValueOnce({ data: null, error: { message: 'not found' } });
    await expect(store.download('a.pdf')).rejects.toThrow('not found');
    bucket.download.mockResolvedValueOnce({ data: null, error: null });
    await expect(store.download('a.pdf')).rejects.toThrow('Stored PDF missing: a.pdf');
  });

  it('uploads the file, then records its revision', async () => {
    const { db, bucket, upsertChain } = fakeDb();
    const bytes = new Uint8Array([1]);

    await createSubmissionPdfStore(db as any).save(storedRecord(), bytes);

    expect(bucket.upload).toHaveBeenCalledWith('sheet-1/customer.pdf', bytes, {
      contentType: 'application/pdf',
      upsert: true,
    });
    expect(upsertChain.upsert).toHaveBeenCalledWith(rowFromRecord(storedRecord()), {
      onConflict: 'build_sheet_id,copy',
    });
  });

  it('throws without recording when the upload fails, and on a record error', async () => {
    const uploadFails = fakeDb();
    uploadFails.bucket.upload.mockResolvedValue({ error: { message: 'quota' } });
    await expect(createSubmissionPdfStore(uploadFails.db as any).save(storedRecord(), new Uint8Array())).rejects.toThrow('quota');
    expect(uploadFails.upsertChain.upsert).not.toHaveBeenCalled();

    const recordFails = fakeDb({ upsertError: { message: 'denied' } });
    await expect(createSubmissionPdfStore(recordFails.db as any).save(storedRecord(), new Uint8Array())).rejects.toThrow('denied');
  });
});
