// Fixed prose for docs/source-form-coverage.md.
export const DOC_INTRO = [
  '# Build sheet coverage of the source forms',
  '',
  'Generated from `frontend/src/lib/flows/sourceForms/` and the module seeds in `frontend/src/lib/flows/modules/`.',
  'Do not edit by hand: run `bun scripts/source-form-coverage.ts` in `frontend/`.',
  '`tests/unit/lib/flows/sourceForms/coverageDoc.test.ts` fails when this file is out of date.',
  '',
  'Each module step is mapped to the paper forms its questions come from. **Evidenced** means a replayed QP sample sheet',
  '(`frontend/tests/unit/lib/flows/qpSheets/`) or a QP document shows it; **inferred** means only the flow design',
  '(FigJam board, build type layouts) suggests it. Field counts are the fields the module seed defines for that step.',
];

export const DOC_FIELD_LEVEL = [
  '## Not yet verified at field level',
  '',
  'This mapping is at module and step level. The blank FM015, FM013, FM046 and FM183 PDFs are not in the repo, so no',
  'field is matched to a line on a paper form yet, and a paper question with no field in the build sheet would not show',
  'up here. To close this, add the four blank PDFs, map each paper question to a field id, and list paper questions the',
  'build sheet leaves out on purpose. Until then the SOW row stays Partial (`docs/adr/0001-phase-ii-sow-alignment.md`, row 2).',
];

export const DOC_OPEN_QUESTIONS = [
  '## Open questions for QP',
  '',
  '- Form numbers: the project records name FM046 as the overmold sheet and FM183 as the BGA, flip chip and COB sheet,',
  '  and this mapping follows them. The headers of `sheet1BgaFlipChip.test.ts` and `sheet5and6Overmold.test.ts` say the',
  '  opposite (FM046 BGA, FM183 overmold). Confirm against the blank PDFs and fix whichever is wrong.',
  '- Every inferred row above: confirm the paper form asks it (for example lead trim on FM013, mold photos on FM046,',
  '  seal methods on FM183, shipping on FM015 and FM183).',
];
