// Staff edits of a build sheet's client answers (#251) work from what the
// client was asked: switched-off (#123) and internal (#121) parts are left
// out, so an internal value can never be typed into answers the client sees,
// and a part nobody was asked can never block a save. Internal fields have
// their own editor (InternalFieldsPanel).
import { activeModules } from '@/lib/flows/activeModules';
import { BUILD_SHEET_FLOW } from '@/lib/flows/buildSheet';
import { clientModules } from '@/lib/flows/clientModules';
import type { ModuleSchemas } from '@/lib/flows/types';
import { validateFlowSubmission, type FlowValidationResult } from '@/lib/flows/validateFlowSubmission';

export const staffEditModules = (pinned: ModuleSchemas): ModuleSchemas => clientModules(activeModules(pinned));

// The same check, and the same cleaned answers, as a client submit.
export const validateStaffFlowEdit = (pinned: ModuleSchemas, answers: unknown): FlowValidationResult =>
  validateFlowSubmission(BUILD_SHEET_FLOW, staffEditModules(pinned), answers);
