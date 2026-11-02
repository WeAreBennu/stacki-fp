import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

vi.mock('@/lib/db/authFetch', () => ({ authFetch: vi.fn() }));

import { useSubmissionPdfDownload } from '@/components/admin/useSubmissionPdfDownload';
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

describe('useSubmissionPdfDownload', () => {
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

  it('opens a blank tab before fetching (preserves the click as a user gesture) and points it at the PDF', async () => {
    vi.mocked(authFetch).mockResolvedValue(okPdfResponse('QP-F-0412-customer.pdf'));
    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));

    await act(() => result.current.download('customer'));

    expect(windowOpen).toHaveBeenCalledWith('', '_blank');
    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1/pdf');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(tab.location.href).toBe('blob:mock');
    expect(result.current.error).toBeNull();
    expect(result.current.downloading).toBeNull();

    vi.mocked(authFetch).mockResolvedValue(okPdfResponse('QP-F-0412-internal.pdf'));
    await act(() => result.current.download('internal'));
    expect(authFetch).toHaveBeenLastCalledWith('/api/submissions/sub-1/pdf?copy=internal');
  });

  it('revokes the blob URL after a delay, once the tab has had time to load it', async () => {
    vi.useFakeTimers();
    try {
      vi.mocked(authFetch).mockResolvedValue(okPdfResponse('build-sheet.pdf'));
      const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));

      await act(() => result.current.download('customer'));
      expect(revokeObjectURL).not.toHaveBeenCalled();

      await act(() => vi.runAllTimersAsync());
      expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    } finally {
      vi.useRealTimers();
    }
  });

  it('falls back to a normal file download when the tab could not be opened (popup blocked)', async () => {
    windowOpen.mockReturnValue(null);
    vi.mocked(authFetch).mockResolvedValue(okPdfResponse('build-sheet-customer.pdf'));
    const clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
      this: HTMLAnchorElement,
    ) {
      expect(this.download).toBe('build-sheet-customer.pdf');
    });

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    await act(() => result.current.download('customer'));

    expect(clickSpy).toHaveBeenCalledTimes(1);
  });

  it('sets downloading while the request is in flight', async () => {
    let resolveFetch: (value: Response) => void;
    vi.mocked(authFetch).mockReturnValue(new Promise((resolve) => { resolveFetch = resolve; }));

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    act(() => {
      void result.current.download('customer');
    });
    await waitFor(() => expect(result.current.downloading).toBe('customer'));

    await act(async () => {
      resolveFetch(okPdfResponse('build-sheet-customer.pdf'));
    });
    expect(result.current.downloading).toBeNull();
  });

  it('closes the opened tab and shows the route error when the response is not ok', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Could not generate the PDF for this submission.' }),
    } as Response);

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    await act(() => result.current.download('customer'));

    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe('Could not generate the PDF for this submission.');
    expect(createObjectURL).not.toHaveBeenCalled();
  });

  it('falls back to a generic message when the error response has no body', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      json: async () => { throw new Error('not json'); },
    } as unknown as Response);

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    await act(() => result.current.download('customer'));

    expect(result.current.error).toBe('Could not open the PDF. Try again.');
  });

  it('closes the opened tab and shows a generic error when the request itself throws', async () => {
    vi.mocked(authFetch).mockRejectedValue(new Error('network down'));

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    await act(() => result.current.download('customer'));

    expect(tab.close).toHaveBeenCalledTimes(1);
    expect(result.current.error).toBe('Could not open the PDF. Try again.');
    expect(result.current.downloading).toBeNull();
  });

  it('falls back to a default filename when Content-Disposition has none, in the popup-blocked path', async () => {
    windowOpen.mockReturnValue(null);
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      headers: new Headers(),
      blob: async () => new Blob(['%PDF-']),
    } as unknown as Response);

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    let downloadedName = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download;
    });

    await act(() => result.current.download('internal'));
    expect(downloadedName).toBe('internal.pdf');
  });

  it('falls back to a default filename when Content-Disposition does not carry one', async () => {
    windowOpen.mockReturnValue(null);
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      headers: new Headers({ 'content-disposition': 'inline' }),
      blob: async () => new Blob(['%PDF-']),
    } as unknown as Response);

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    let downloadedName = '';
    vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download;
    });

    await act(() => result.current.download('customer'));
    expect(downloadedName).toBe('customer.pdf');
  });
});
