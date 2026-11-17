import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { useSubmissionPdfOpen } from '@/components/submissions/useSubmissionPdfOpen';
import { authFetch } from '@/lib/db/authFetch';

function okPdfResponse(filename: string) {
  return {
    ok: true,
    headers: new Headers({ 'content-disposition': `attachment; filename="${filename}"` }),
    blob: async () => new Blob(['%PDF-'], { type: 'application/pdf' }),
  } as unknown as Response;
}

function fakeTab() {
  return { location: { href: '' }, close: vi.fn() };
}

describe('useSubmissionPdfOpen', () => {
  let createObjectURL: ReturnType<typeof vi.fn>;
  let revokeObjectURL: ReturnType<typeof vi.fn>;
  let windowOpen: ReturnType<typeof vi.fn>;
  let tab: ReturnType<typeof fakeTab>;

  beforeEach(() => {
    vi.clearAllMocks();
    createObjectURL = vi.fn(() => 'blob:mock');
    revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    tab = fakeTab();
    windowOpen = vi.spyOn(window, 'open').mockImplementation(() => tab as unknown as Window);
  });

  it('opens a blank tab before fetching and points it at the submission PDF', async () => {
    vi.mocked(authFetch).mockResolvedValue(okPdfResponse('BS-AB12CD34.pdf'));
    const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));

    await act(() => result.current.open());

    expect(windowOpen).toHaveBeenCalledWith('', '_blank');
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/mine/BS-AB12CD34/pdf');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(tab.location.href).toBe('blob:mock');
    expect(result.current.error).toBeNull();
    expect(result.current.opening).toBe(false);
  });

  it('revokes the blob URL after a delay', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(authFetch).mockResolvedValue(okPdfResponse('build-sheet.pdf'));
      const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));

      await act(() => result.current.open());
      expect(revokeObjectURL).not.toHaveBeenCalled();

      await act(() => vi.runAllTimersAsync());
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    } finally {
      vi.useRealTimers();
    }
  });

  it('falls back to a normal file download when the tab could not be opened (popup blocked)', async () => {
    windowOpen.mockReturnValue(null);
    vi.mocked(authFetch).mockResolvedValue(okPdfResponse('build-sheet.pdf'));
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('build-sheet.pdf');
    });

    const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));
    await act(() => result.current.open());

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('falls back to a default filename when Content-Disposition carries none', async () => {
    windowOpen.mockReturnValue(null);
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      headers: new Headers(),
      blob: async () => new Blob(['%PDF-']),
    } as unknown as Response);

    const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));
    let downloadedName = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download;
    });

    await act(() => result.current.open());
    expect(downloadedName).toBe('submission.pdf');
  });

  it('sets opening while the request is in flight', async () => {
    let resolveFetch: (value: Response) => void;
    vi.mocked(authFetch).mockReturnValue(new Promise((resolve) => { resolveFetch = resolve; }));

    const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));
    act(() => {
      void result.current.open();
    });
    await waitFor(() => expect(result.current.opening).toBe(true));

    await act(async () => {
      resolveFetch(okPdfResponse('build-sheet.pdf'));
    });
    expect(result.current.opening).toBe(false);
  });

  it('closes the opened tab and shows the route error when the response is not ok', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Could not generate the PDF for this submission.' }),
    } as Response);

    const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));
    await act(() => result.current.open());

    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe('Could not generate the PDF for this submission.');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('falls back to a generic message when the error response has no body', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      json: async () => { throw new Error('not json'); },
    } as unknown as Response);

    const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));
    await act(() => result.current.open());

    expect(result.current.error).toBe('Could not open the PDF. Try again.');
  });

  it('closes the opened tab and shows a generic error when the request itself throws', async () => {
    vi.mocked(authFetch).mockRejectedValue(new Error('network down'));

    const { result } = renderHook(() => useSubmissionPdfOpen('BS-AB12CD34'));
    await act(() => result.current.open());

    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe('Could not open the PDF. Try again.');
    expect(result.current.opening).toBe(false);
  });
});
