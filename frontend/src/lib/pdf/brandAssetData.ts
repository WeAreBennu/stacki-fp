// The QP logo and Google's Fira TTF builds, inlined into the server bundle
// as data URLs. Loaded only through brandAssets.ts's dynamic import, so the
// ~1.5 MB of base64 is evaluated on the first PDF request, not on every
// route.
//
// TTF, not the site's WOFF2 files in public/fonts: pdf-lib copies a font
// file into the PDF as-is, and PDF viewers cannot read WOFF2 there, so they
// fall back to a substitute font. Google's builds also cover Greek and the
// math symbols build sheets use (Ω, Δ, ≤, ≥, →).
import logo from '../../../public/brand/qp-logo-horizontal-white.png?inline';
import fontRegular from '@expo-google-fonts/fira-sans/400Regular/FiraSans_400Regular.ttf?inline';
import fontSemiBold from '@expo-google-fonts/fira-sans/600SemiBold/FiraSans_600SemiBold.ttf?inline';
import fontMono from '@expo-google-fonts/fira-mono/400Regular/FiraMono_400Regular.ttf?inline';

export const BRAND_ASSET_DATA_URLS = { logo, fontRegular, fontSemiBold, fontMono };
