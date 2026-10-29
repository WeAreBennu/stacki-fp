import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { loadBrandAssets } from '@/lib/pdf/brandAssets';

function okResponse(bytes: number[]) {
  return { ok: true, arrayBuffer: async () => new Uint8Array(bytes).buffer } as Response;
}

describe('loadBrandAssets', () => {
  const originalFetch = global.fetch;

  beforeEach(() => {
    global.fetch = vi.fn();
  });

  afterEach(() => {
    global.fetch = originalFetch;
  });

  it('fetches the logo and the three fonts from the given origin', async () => {
    vi.mocked(global.fetch).mockImplementation(async (input) => {
      const url = String(input);
      if (url.includes('qp-logo')) return okResponse([1]);
      if (url.includes('FiraSans-Regular')) return okResponse([2]);
      if (url.includes('FiraSans-SemiBold')) return okResponse([3]);
      if (url.includes('FiraMono-Regular')) return okResponse([4]);
      throw new Error(`unexpected fetch: ${url}`);
    });

    const assets = await loadBrandAssets('https://portal.test');

    expect(assets.logo).toEqual(new Uint8Array([1]));
    expect(assets.fontRegular).toEqual(new Uint8Array([2]));
    expect(assets.fontSemiBold).toEqual(new Uint8Array([3]));
    expect(assets.fontMono).toEqual(new Uint8Array([4]));
    expect(global.fetch).toHaveBeenCalledWith(new URL('/brand/qp-logo-horizontal-white.png', 'https://portal.test'));
  });

  it('throws a clear error when an asset fails to load', async () => {
    vi.mocked(global.fetch).mockResolvedValue({ ok: false } as Response);

    await expect(loadBrandAssets('https://portal.test')).rejects.toThrow('Could not load brand asset');
  });
});
