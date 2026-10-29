// Real brand assets for tests, read from disk (tests run under Node, so
// filesystem access is fine here - the production route loads them over
// HTTP instead, see brandAssets.ts).
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { BrandAssets } from '@/lib/pdf/brandAssets';

const PUBLIC_DIR = path.resolve(__dirname, '../../../../public');

export function testBrandAssets(): BrandAssets {
  return {
    logo: new Uint8Array(readFileSync(path.join(PUBLIC_DIR, 'brand/qp-logo-horizontal-white.png'))),
    fontRegular: new Uint8Array(readFileSync(path.join(PUBLIC_DIR, 'fonts/FiraSans-Regular.woff2'))),
    fontSemiBold: new Uint8Array(readFileSync(path.join(PUBLIC_DIR, 'fonts/FiraSans-SemiBold.woff2'))),
    fontMono: new Uint8Array(readFileSync(path.join(PUBLIC_DIR, 'fonts/FiraMono-Regular.woff2'))),
  };
}
