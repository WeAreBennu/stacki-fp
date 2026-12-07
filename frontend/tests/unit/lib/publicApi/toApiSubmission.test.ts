import { describe, expect, it } from 'vitest';
import { toApiSubmission, toApiSubmissionSummary } from '@/lib/publicApi/toApiSubmission';
import { NAMES, ROW, SUMMARY } from './fixtures';

const NO_NAMES = { emails: new Map(), companies: new Map() };

describe('toApiSubmissionSummary', () => {
  it('names the company and the submitter instead of exposing their ids', () => {
    expect(toApiSubmissionSummary(ROW, NAMES)).toEqual(SUMMARY);
  });

  it('answers null for what is missing or unknown', () => {
    const bare = { ...ROW, company_id: null, document_number: undefined, document_revision: undefined };
    expect(toApiSubmissionSummary(bare, NO_NAMES)).toMatchObject({
      company: null,
      submitted_by: null,
      document_number: null,
      document_revision: null,
    });
    expect(toApiSubmissionSummary(ROW, NO_NAMES).company).toBeNull();
  });

  it('fails loudly when a row drifts from the contract', () => {
    expect(() => toApiSubmissionSummary({ ...ROW, status: 'archived' as never }, NAMES)).toThrow();
  });
});

describe('toApiSubmission', () => {
  it('adds the answers, the internal answers and the review fields, and no row ids', () => {
    const internal = { start: { qp_review: { signed_by: 'QA' } } };
    const result = toApiSubmission(ROW, NAMES, internal);
    expect(result).toEqual({
      ...SUMMARY,
      form_data: ROW.form_data,
      internal_data: internal,
      review_notes: 'Looks fine',
      reviewed_by: 'qa@qp.example',
      rule_warnings: [],
      flow_version: 1,
    });
    expect(JSON.stringify(result)).not.toMatch(/row-uuid|user-1|company-1|schema-uuid|reviewer-1/);
  });

  it('fills defaults for a legacy row', () => {
    const legacy = { ...ROW, form_data: null as never, review_notes: null, reviewed_by: null, rule_warnings: undefined, flow_version: undefined };
    expect(toApiSubmission(legacy, NAMES, {})).toMatchObject({
      form_data: {},
      review_notes: null,
      reviewed_by: null,
      rule_warnings: [],
      flow_version: null,
    });
  });
});
