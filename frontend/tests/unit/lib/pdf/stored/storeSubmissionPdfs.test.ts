import { describe, expect, it, vi } from 'vitest';
import { storeSubmissionPdfs } from '@/lib/pdf/stored';
import { fakeDeps, SUBMISSION } from './fixtures';

describe('storeSubmissionPdfs', () => {
  it('renders and stores both copies of the new submission', async () => {
    const deps = fakeDeps();
    const load = vi.fn().mockResolvedValue(SUBMISSION);

    await storeSubmissionPdfs(deps, load, 'sheet-1');

    expect(load).toHaveBeenCalledWith('sheet-1');
    expect(deps.render.mock.calls.map(([, copy]) => copy)).toEqual(['customer', 'internal']);
    expect(deps.store.save.mock.calls.map(([record]) => record.path)).toEqual([
      'sheet-1/customer.pdf',
      'sheet-1/internal.pdf',
    ]);
  });

  it('reports a failed copy and still stores the other', async () => {
    const deps = fakeDeps();
    deps.render.mockRejectedValueOnce(new Error('render'));

    await storeSubmissionPdfs(deps, async () => SUBMISSION, 'sheet-1');

    expect(deps.report).toHaveBeenCalledWith(expect.any(Error), {
      submissionId: 'sheet-1',
      copy: 'customer',
      step: 'render PDF on submit',
    });
    expect(deps.store.save).toHaveBeenCalledTimes(1);
  });

  it('reports a failed load and renders nothing', async () => {
    const deps = fakeDeps();

    await storeSubmissionPdfs(deps, async () => Promise.reject(new Error('db')), 'sheet-1');

    expect(deps.report).toHaveBeenCalledWith(
      expect.any(Error),
      expect.objectContaining({ step: 'load submission for PDF' }),
    );
    expect(deps.render).not.toHaveBeenCalled();
  });

  it('does nothing when the submission cannot be found', async () => {
    const deps = fakeDeps();
    await storeSubmissionPdfs(deps, async () => null, 'sheet-1');
    expect(deps.render).not.toHaveBeenCalled();
    expect(deps.report).not.toHaveBeenCalled();
  });
});
