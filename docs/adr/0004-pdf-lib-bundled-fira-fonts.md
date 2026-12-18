# 0004. Generate PDFs with pdf-lib and bundled Fira TTF fonts

- Status: Accepted
- Date: 2026-11-02
- Recorded: 2026-12-17 (WeAreBennu/stacki-fp#175)
- Related: #11 (PDF export issue), #168 (QP design system and Fira fonts), #169 (PDF generation), #256 (store PDFs on submit), ADR 0001 (row 4b, D4), ADR 0003

## Context

Each submitted build sheet needs a downloadable PDF in two variants: a customer copy and an internal QP copy (adding status, reviewer email, and review notes). Because the server runs on Cloudflare Workers (ADR 0003), PDF generation cannot launch a local headless browser binary and should not rely on the Worker fetching static font or image assets from its own origin at request time.

## Decision

Build PDFs in memory with `pdf-lib` (`^1.17.1`) and `@pdf-lib/fontkit` (`^1.1.1`) under `frontend/src/lib/pdf/`, introduced in PR #169 (closing #11):

- Render PDFs procedurally as `Uint8Array` in `renderSubmissionPdf.ts` and `pdfContext.ts`, drawing only filled sections and wrapping long values across pages (`renderHeader.ts`, `renderSection.ts`, `renderField.ts`, `wrapText.ts`).
- Bundle the QP logo (`frontend/public/brand/qp-logo-horizontal-white.png?inline`) and Google's Fira TTF builds from `@expo-google-fonts/fira-sans` (`0.4.1`, Regular and SemiBold) and `@expo-google-fonts/fira-mono` (`0.4.1`, Regular) as inline base64 data URLs in `frontend/src/lib/pdf/brandAssetData.ts` (about 1.5 MB).
- Load `brandAssetData.ts` through a dynamic `import()` in `frontend/src/lib/pdf/brandAssets.ts` (`loadBrandAssets`) and cache the decoded bytes per Worker instance, so non-PDF routes do not pay the decode cost and PDF generation makes no self-fetch.
- Use TTF files instead of the site's WOFF2 fonts in `frontend/public/fonts/`, because `pdf-lib` embeds font bytes as-is and PDF viewers cannot read WOFF2 inside a PDF. Google's TTF builds also cover Greek and math symbols used in build sheets.
- Embed each font whole rather than subsetting, because `pdf-lib`'s subsetter drops glyphs from Google's Fira builds (for example, `Die 5 µm` rendered as `5`).
- Sanitize text before drawing (`frontend/src/lib/pdf/sanitizeForFont.ts`), replacing unsupported technical symbols (`Ω`, `Δ`, `≤`, `≥`, `→`) with ASCII equivalents (`ohm`, `delta`, `<=`, `>=`, `->`) and any other missing glyph with `?`.

PR #256 (2026-12-07, `supabase/migrations/20261207130000_submission_pdfs.sql`, `frontend/src/lib/pdf/stored/`) kept this renderer and added storing both copies on submit in the private `submission-pdfs` Supabase Storage bucket, tracked in the service-role-only `submission_pdfs` table, with on-request rendering retained as a fallback when a stored copy is missing or stale.

## Consequences

- PDF generation runs inside the Worker with no external browser service and no runtime network fetch for brand assets.
- Output PDF files are larger than subsetted PDFs because the three Fira fonts are embedded whole.
- The server bundle includes about 1.5 MB of base64 font and logo data, decoded once per Worker instance on the first PDF render.
- PDF layout is maintained in TypeScript drawing code rather than HTML/CSS templates, so visual changes require updating `frontend/src/lib/pdf/`.
