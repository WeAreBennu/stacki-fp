// Writes docs/source-form-coverage.md from the source form mapping and the
// module seeds. Run from frontend/: bun scripts/source-form-coverage.ts
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { BUILD_SHEET_MODULES } from '../src/lib/flows/modules';
import { coverageBySourceForm, renderCoverageDoc, SOURCE_FORMS_BY_STEP } from '../src/lib/flows/sourceForms';

const docPath = fileURLToPath(new URL('../../docs/source-form-coverage.md', import.meta.url));
writeFileSync(docPath, renderCoverageDoc(coverageBySourceForm(BUILD_SHEET_MODULES, SOURCE_FORMS_BY_STEP)));
console.log(`Wrote ${docPath}`);
