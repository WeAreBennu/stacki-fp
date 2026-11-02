// Loads the QP brand assets (logo, Fira fonts) the PDF embeds. They are
// bundled with the server code (see brandAssetData.ts) rather than fetched
// from the site at request time, so a PDF never depends on the worker
// reaching its own origin.
export interface BrandAssets {
  logo: Uint8Array;
  fontRegular: Uint8Array;
  fontSemiBold: Uint8Array;
  fontMono: Uint8Array;
}

function dataUrlBytes(dataUrl: string): Uint8Array {
  const base64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
  return Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
}

let cached: Promise<BrandAssets> | null = null;

async function decode(): Promise<BrandAssets> {
  const { BRAND_ASSET_DATA_URLS: urls } = await import('./brandAssetData');
  return {
    logo: dataUrlBytes(urls.logo),
    fontRegular: dataUrlBytes(urls.fontRegular),
    fontSemiBold: dataUrlBytes(urls.fontSemiBold),
    fontMono: dataUrlBytes(urls.fontMono),
  };
}

// Decoded once per worker instance and reused by every later download.
export function loadBrandAssets(): Promise<BrandAssets> {
  cached ??= decode();
  return cached;
}
