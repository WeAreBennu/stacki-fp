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

describe('useSubmissionPdfDownload', () => {
  let createObjectURL: ReturnType<typeof vi.fn>;
  let revokeObjectURL: ReturnType<typeof vi.fn>;
  let clickSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    vi.clearAllMocks();
    createObjectURL = vi.fn(() => 'blob:mock');
    revokeObjectURL = vi.fn();
    vi.stubGlobal('URL', Object.assign(URL, { createObjectURL, revokeObjectURL }));
    clickSpy = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
  });

  it('downloads the customer copy by default and the internal copy on request', async () => {
    vi.mocked(authFetch).mockResolvedValue(okPdfResponse('QP-F-0412-customer.pdf'));
    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));

    await act(() => result.current.download('customer'));

    expect(authFetch).toHaveBeenCalledWith('/api/submissions/sub-1/pdf');
    expect(createObjectURL).toHaveBeenCalledTimes(1);
    expect(clickSpy).toHaveBeenCalledTimes(1);
    expect(revokeObjectURL).toHaveBeenCalledWith('blob:mock');
    expect(result.current.error).toBeNull();
    expect(result.current.downloading).toBeNull();

    vi.mocked(authFetch).mockResolvedValue(okPdfResponse('QP-F-0412-internal.pdf'));
    await act(() => result.current.download('internal'));
    expect(authFetch).toHaveBeenLastCalledWith('/api/submissions/sub-1/pdf?copy=internal');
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

  it('shows the route error and skips the download when the response is not ok', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: false,
      json: async () => ({ error: 'Could not generate the PDF for this submission.' }),
    } as Response);

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    await act(() => result.current.download('customer'));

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

    expect(result.current.error).toBe('Could not download the PDF. Try again.');
  });

  it('shows a generic error when the request itself throws', async () => {
    vi.mocked(authFetch).mockRejectedValue(new Error('network down'));

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    await act(() => result.current.download('customer'));

    expect(result.current.error).toBe('Could not download the PDF. Try again.');
    expect(result.current.downloading).toBeNull();
  });

  it('falls back to a default filename when Content-Disposition has none', async () => {
    vi.mocked(authFetch).mockResolvedValue({
      ok: true,
      headers: new Headers(),
      blob: async () => new Blob(['%PDF-']),
    } as unknown as Response);

    const { result } = renderHook(() => useSubmissionPdfDownload('sub-1'));
    let downloadedName = '';
    clickSpy.mockImplementation(function (this: HTMLAnchorElement) {
      downloadedName = this.download;
    });

    await act(() => result.current.download('internal'));
    expect(downloadedName).toBe('internal.pdf');
  });
});
