// Loads the QP brand assets (logo, Fira fonts) the PDF embeds, as static
// files served over HTTP rather than read from disk - this keeps the PDF
// module portable to Cloudflare's edge runtime, which has no filesystem
// access to the public/ folder at request time.
export interface BrandAssets {
  logo: Uint8Array;
  fontRegular: Uint8Array;
  fontSemiBold: Uint8Array;
  fontMono: Uint8Array;
}

async function fetchAsset(origin: string, path: string): Promise<Uint8Array> {
  const response = await fetch(new URL(path, origin));
  if (!response.ok) throw new Error(`Could not load brand asset: ${path}`);
  return new Uint8Array(await response.arrayBuffer());
}

export async function loadBrandAssets(origin: string): Promise<BrandAssets> {
  const [logo, fontRegular, fontSemiBold, fontMono] = await Promise.all([
    fetchAsset(origin, '/brand/qp-logo-horizontal-white.png'),
    fetchAsset(origin, '/fonts/FiraSans-Regular.woff2'),
    fetchAsset(origin, '/fonts/FiraSans-SemiBold.woff2'),
    fetchAsset(origin, '/fonts/FiraMono-Regular.woff2'),
  ]);
  return { logo, fontRegular, fontSemiBold, fontMono };
}
