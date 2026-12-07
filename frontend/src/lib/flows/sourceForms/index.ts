// Which of QP's paper forms (FM015, FM013, FM046, FM183) each build sheet
// module step comes from. Module and step level for now; field level waits
// for the blank source PDFs. docs/source-form-coverage.md is generated from it.
import { ASSEMBLY_SOURCE_FORMS } from './assemblyMapping';
import { SHARED_SOURCE_FORMS } from './sharedMapping';
import type { SourceFormMapping } from './types';

export const SOURCE_FORMS_BY_STEP: SourceFormMapping = { ...SHARED_SOURCE_FORMS, ...ASSEMBLY_SOURCE_FORMS };

export { SOURCE_FORMS, SOURCE_FORM_TITLES } from './types';
export type { ModuleOutline, SourceForm, SourceFormMapping, StepSource } from './types';
export { coverageBySourceForm } from './coverageBySourceForm';
export type { FormCoverage, CoverageRow } from './coverageBySourceForm';
export { formsForModule } from './formsForModule';
export { mappingGaps } from './mappingGaps';
export { renderCoverageDoc } from './renderCoverageDoc';
