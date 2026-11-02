import { describe, it, expect } from 'vitest';
import { loadBrandAssets } from '@/lib/pdf/brandAssets';

const TRUETYPE = [0x00, 0x01, 0x00, 0x00];
const PNG = [0x89, 0x50, 0x4e, 0x47];

const magic = (bytes: Uint8Array) => Array.from(bytes.slice(0, 4));

describe('loadBrandAssets', () => {
  it('decodes the bundled fonts as TrueType, not WOFF2', async () => {
    const assets = await loadBrandAssets();
    expect(magic(assets.fontRegular)).toEqual(TRUETYPE);
    expect(magic(assets.fontSemiBold)).toEqual(TRUETYPE);
    expect(magic(assets.fontMono)).toEqual(TRUETYPE);
  });

  it('decodes the bundled logo as a PNG', async () => {
    const assets = await loadBrandAssets();
    expect(magic(assets.logo)).toEqual(PNG);
  });

  it('decodes once and reuses the result for later downloads', async () => {
    expect(await loadBrandAssets()).toBe(await loadBrandAssets());
  });
});
