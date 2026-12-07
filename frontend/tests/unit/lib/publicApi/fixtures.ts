// A build_sheets row and the names it points at, for the public API tests.
import type { Names } from '@/lib/publicApi/lookupNames';
import type { SubmissionRow } from '@/lib/publicApi/submissionRows';

export const ROW: SubmissionRow = {
  id: 'row-uuid',
  user_id: 'user-1',
  company_id: 'company-1',
  form_id: null,
  form_schema_id: 'schema-uuid',
  status: 'submitted',
  form_data: { start: { part: 'X1' } },
  review_notes: 'Looks fine',
  reviewed_by: 'reviewer-1',
  reference: 'BS-1A2B3C4D',
  document_number: 'QP-F-001',
  document_revision: 'C',
  version: 3,
  module_revisions: { backgrind: 2 },
  flow_version: 1,
  rule_warnings: [],
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-02T10:00:00.000Z',
};

export const NAMES: Names = {
  emails: new Map([
    ['user-1', 'buyer@acme.example'],
    ['reviewer-1', 'qa@qp.example'],
  ]),
  companies: new Map([['company-1', { slug: 'acme-inc', name: 'Acme Inc' }]]),
};

export const SUMMARY = {
  reference: 'BS-1A2B3C4D',
  status: 'submitted',
  document_number: 'QP-F-001',
  document_revision: 'C',
  company: { slug: 'acme-inc', name: 'Acme Inc' },
  submitted_by: 'buyer@acme.example',
  version: 3,
  created_at: '2026-12-01T10:00:00.000Z',
  updated_at: '2026-12-02T10:00:00.000Z',
};
