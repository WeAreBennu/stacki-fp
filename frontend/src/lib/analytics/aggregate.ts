import { summarizeCustomers } from './aggregateCustomers';
import { summarizeValidationErrors } from './aggregateErrors';
import type {
  AnalyticsData,
  AnalyticsRange,
  BuildSheetMetricRow,
  CompanyLabelRow,
  DraftMetricRow,
  ProfileLabelRow,
  ValidationEventRow,
} from './types';

const TOP_LIMIT = 10;

export interface AnalyticsInput {
  range: AnalyticsRange;
  buildSheets: BuildSheetMetricRow[];
  drafts: DraftMetricRow[];
  validationEvents: ValidationEventRow[];
  companies: CompanyLabelRow[];
  profiles: ProfileLabelRow[];
}

function durationSeconds(row: BuildSheetMetricRow): number | null {
  if (!row.started_at || !row.submitted_at) return null;
  const started = Date.parse(row.started_at);
  const submitted = Date.parse(row.submitted_at);
  if (!Number.isFinite(started) || !Number.isFinite(submitted) || submitted < started) return null;
  return (submitted - started) / 1000;
}

export function computeAnalytics(input: AnalyticsInput): AnalyticsData {
  const submitted = input.buildSheets.filter((row) => row.status !== 'draft');
  const legacyDrafts = input.buildSheets.length - submitted.length;
  const draftCount = legacyDrafts + input.drafts.length;
  const submittedCount = submitted.length;
  const startedCount = submittedCount + draftCount;
  const completionRate = startedCount === 0 ? null : Math.round((submittedCount / startedCount) * 1000) / 10;

  let totalDuration = 0;
  let timedSubmissionCount = 0;
  for (const row of submitted) {
    const seconds = durationSeconds(row);
    if (seconds !== null) {
      totalDuration += seconds;
      timedSubmissionCount += 1;
    }
  }

  const { topErrors, fieldErrors } = summarizeValidationErrors(input.validationEvents, TOP_LIMIT);
  return {
    range: input.range,
    summary: {
      submittedCount,
      draftCount,
      startedCount,
      completionRate,
      averageCompletionSeconds: timedSubmissionCount === 0 ? null : totalDuration / timedSubmissionCount,
      timedSubmissionCount,
    },
    topErrors,
    fieldErrors,
    topCustomers: summarizeCustomers(submitted, input.companies, input.profiles, TOP_LIMIT),
  };
}
