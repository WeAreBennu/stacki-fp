import { describe, expect, it } from 'vitest';
import { submissionPdfBytes } from '@/lib/pdf/stored';
import { fakeDeps, storedRecord, SUBMISSION } from './fixtures';

describe('submissionPdfBytes', () => {
  it('serves the stored copy when it is current, without rendering', async () => {
    const deps = fakeDeps();
    deps.store.find.mockResolvedValue(storedRecord());

    expect(await submissionPdfBytes(deps, SUBMISSION, 'customer')).toEqual(new Uint8Array([9]));
    expect(deps.store.download).toHaveBeenCalledWith('sheet-1/customer.pdf');
    expect(deps.render).not.toHaveBeenCalled();
    expect(deps.store.save).not.toHaveBeenCalled();
  });

  it('renders and stores when nothing is stored yet (older submissions)', async () => {
    const deps = fakeDeps();

    expect(await submissionPdfBytes(deps, SUBMISSION, 'internal')).toEqual(new Uint8Array([1, 2]));
    expect(deps.revisionOf).toHaveBeenCalledWith(SUBMISSION, 'internal');
    expect(deps.render).toHaveBeenCalledWith(SUBMISSION, 'internal');
    expect(deps.store.save).toHaveBeenCalledWith(
      {
        submissionId: 'sheet-1',
        copy: 'internal',
        path: 'sheet-1/internal.pdf',
        revision: storedRecord().revision,
        generatedAt: '2026-12-07T12:00:00.000Z',
      },
      new Uint8Array([1, 2]),
    );
  });

  it('re-renders and refreshes a stale copy after a staff edit', async () => {
    const deps = fakeDeps();
    deps.store.find.mockResolvedValue(storedRecord());
    deps.revisionOf.mockResolvedValue({ ...storedRecord().revision, sheetVersion: 4 });

    expect(await submissionPdfBytes(deps, SUBMISSION, 'customer')).toEqual(new Uint8Array([1, 2]));
    expect(deps.store.download).not.toHaveBeenCalled();
    expect(deps.store.save.mock.lastCall?.[0].revision.sheetVersion).toBe(4);
  });

  it('falls back to rendering when reading storage fails, and reports it', async () => {
    const deps = fakeDeps();
    deps.store.find.mockResolvedValue(storedRecord());
    deps.store.download.mockRejectedValue(new Error('gone'));

    expect(await submissionPdfBytes(deps, SUBMISSION, 'customer')).toEqual(new Uint8Array([1, 2]));
    expect(deps.report).toHaveBeenCalledWith(expect.any(Error), {
      submissionId: 'sheet-1',
      copy: 'customer',
      step: 'read stored PDF',
    });
  });

  it('still returns the rendered bytes when storing them fails', async () => {
    const deps = fakeDeps();
    deps.store.save.mockRejectedValue(new Error('bucket down'));

    expect(await submissionPdfBytes(deps, SUBMISSION, 'customer')).toEqual(new Uint8Array([1, 2]));
    expect(deps.report).toHaveBeenCalledWith(expect.any(Error), expect.objectContaining({ step: 'store PDF' }));
  });

  it('throws when the render itself fails', async () => {
    const deps = fakeDeps();
    deps.render.mockRejectedValue(new Error('render'));
    await expect(submissionPdfBytes(deps, SUBMISSION, 'customer')).rejects.toThrow('render');
  });
});
