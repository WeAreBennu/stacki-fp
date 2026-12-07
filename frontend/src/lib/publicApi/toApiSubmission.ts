// Maps build_sheets rows to the public contract (./schemas). Parsing
// through the schema makes a drift between the database and the contract
// fail loudly here instead of reaching a caller.

import type { InternalData } from '@/lib/flows/internalData';
import type { Names } from './lookupNames';
import { apiSubmissionSchema, apiSubmissionSummarySchema, type ApiSubmission, type ApiSubmissionSummary } from './schemas';
import type { SubmissionRow, SummaryRow } from './submissionRows';

const emailOf = (names: Names, id: string | null | undefined) => (id ? names.emails.get(id) ?? null : null);

export function toApiSubmissionSummary(row: SummaryRow, names: Names): ApiSubmissionSummary {
  return apiSubmissionSummarySchema.parse({
    reference: row.reference,
    status: row.status,
    document_number: row.document_number ?? null,
    document_revision: row.document_revision ?? null,
    company: row.company_id ? names.companies.get(row.company_id) ?? null : null,
    submitted_by: emailOf(names, row.user_id),
    version: row.version,
    created_at: row.created_at,
    updated_at: row.updated_at,
  });
}

export function toApiSubmission(row: SubmissionRow, names: Names, internal: InternalData): ApiSubmission {
  return apiSubmissionSchema.parse({
    ...toApiSubmissionSummary(row, names),
    form_data: row.form_data ?? {},
    internal_data: internal,
    review_notes: row.review_notes ?? null,
    reviewed_by: emailOf(names, row.reviewed_by),
    rule_warnings: row.rule_warnings ?? [],
    flow_version: row.flow_version ?? null,
  });
}
