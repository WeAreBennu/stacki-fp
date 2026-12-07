// QP's four paper build sheets that the combined build sheet replaces
// (SOW QPTE2610 and Phase II SOW QPTE2614). Codes and titles follow the
// project records; the blank PDFs are not in the repo yet.
export type SourceForm = 'FM015' | 'FM013' | 'FM046' | 'FM183';

export const SOURCE_FORMS: readonly SourceForm[] = ['FM015', 'FM013', 'FM046', 'FM183'];

export const SOURCE_FORM_TITLES: Record<SourceForm, string> = {
  FM015: 'Back grinding / wafer prep and dicing build sheet',
  FM013: 'Standard assembly build sheet',
  FM046: 'Overmold assembly build sheet',
  FM183: 'BGA, flip chip and COB assembly build sheet',
};

// One claim that a module step carries questions from some source forms.
// `inferred` is true when no sample sheet or QP document shows it, only the
// flow design (board, layouts) suggests it.
export interface StepSource {
  forms: readonly SourceForm[];
  evidence: string;
  inferred: boolean;
}

// Module slug -> step id -> the claims for that step. Keys are slugs and step
// ids, never seed objects: after the first seed the database owns the content.
export type SourceFormMapping = Readonly<Record<string, Readonly<Record<string, readonly StepSource[]>>>>;

// The parts of a module the coverage helpers read; seeds and DB rows both fit.
export interface ModuleOutline {
  slug: string;
  name: string;
  steps: readonly { id: string; title: string; fields: readonly { id: string; label: string }[] }[];
}
