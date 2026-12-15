// Short evidence labels for the source form mapping. Sheet tests live in
// tests/unit/lib/flows/qpSheets/ and replay QP's filled sample sheets.
import type { SourceForm, StepSource } from './types';

export const EVIDENCE = {
  sheet1: 'sheet1BgaFlipChip.test.ts (sample sheet 1, BGA flip chip)',
  sheet2: 'sheet2StandardCob.test.ts (sample sheet 2, standard COB)',
  sheet3: 'sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN)',
  sheet4: 'sheet3and4WaferPrepQfn.test.ts (sample sheet 4, backgrind / dicing)',
  sheet5and6: 'sheet5and6Overmold.test.ts (sample sheets 5 and 6, overmold)',
  sheet6: 'sheet5and6Overmold.test.ts (sample sheet 6, overmold QFN80)',
  bgaTypeFirst: 'bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250)',
  header: 'QP planning notes 2026-10-06: the header is the same on every sheet',
  layouts: 'BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board)',
  defaultUnit: 'added for the portal to save picking a unit on every field; not on a source form',
  board: 'module seed comment (FigJam board), no sample sheet',
} as const;

export function evidenced(forms: readonly SourceForm[], ...labels: string[]): StepSource {
  return { forms, evidence: labels.join('; '), inferred: false };
}

export function inferred(forms: readonly SourceForm[], ...labels: string[]): StepSource {
  return { forms, evidence: labels.join('; '), inferred: true };
}
