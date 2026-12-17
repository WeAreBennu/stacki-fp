import { describe, expect, it } from 'vitest';
import { computeAnalytics } from '@/lib/analytics/aggregate';

describe('computeAnalytics', () => {
  it('returns empty metrics with null rates when there are no records', () => {
    expect(
      computeAnalytics({
        range: '30d',
        buildSheets: [],
        drafts: [],
        validationEvents: [],
        companies: [],
        profiles: [],
      }),
    ).toEqual({
      range: '30d',
      summary: {
        submittedCount: 0,
        draftCount: 0,
        startedCount: 0,
        completionRate: null,
        averageCompletionSeconds: null,
        timedSubmissionCount: 0,
      },
      topErrors: [],
      fieldErrors: [],
      topCustomers: [],
    });
  });

  it('computes counts, completion rate, average duration, errors, and customer rankings', () => {
    const result = computeAnalytics({
      range: '7d',
      buildSheets: [
        {
          user_id: 'u1',
          company_id: 'c1',
          status: 'submitted',
          created_at: '2026-12-12T10:00:00Z',
          started_at: '2026-12-12T09:00:00Z',
          submitted_at: '2026-12-12T10:00:00Z',
        },
        {
          user_id: 'u2',
          company_id: null,
          status: 'approved',
          created_at: '2026-12-13T10:00:00Z',
          started_at: '2026-12-13T09:30:00Z',
          submitted_at: '2026-12-13T10:00:00Z',
        },
        {
          user_id: 'u1',
          company_id: 'c1',
          status: 'under_review',
          created_at: '2026-12-14T10:00:00Z',
          started_at: null,
          submitted_at: null,
        },
        {
          user_id: 'u3',
          company_id: null,
          status: 'rejected',
          created_at: '2026-12-15T10:00:00Z',
          started_at: '2026-12-15T11:00:00Z',
          submitted_at: '2026-12-15T10:00:00Z',
        },
        {
          user_id: 'u4',
          company_id: null,
          status: 'submitted',
          created_at: '2026-12-11T10:00:00Z',
          started_at: 'not-a-date',
          submitted_at: '2026-12-11T10:00:00Z',
        },
        {
          user_id: 'u1',
          company_id: 'c1',
          status: 'draft',
          created_at: '2026-12-12T12:00:00Z',
          started_at: null,
          submitted_at: null,
        },
      ],
      drafts: [{ created_at: '2026-12-16T08:00:00Z' }],
      validationEvents: [
        { field_key: 'wafer.thickness', error_message: 'Required' },
        { field_key: 'wafer.thickness', error_message: 'Required' },
        { field_key: 'wafer.thickness', error_message: 'Must be positive' },
        { field_key: 'wafer.diameter', error_message: 'Z error' },
        { field_key: 'wafer.diameter', error_message: 'A error' },
        { field_key: 'alpha.field', error_message: 'Required' },
        { field_key: 'wafer.diameter', error_message: 'Z error' },
        { field_key: 'wafer.diameter', error_message: 'Z error' },
      ],
      companies: [{ id: 'c1', name: 'Acme Semi', slug: 'acme-semi' }],
      profiles: [
        { id: 'u1', email: 'a@acme.com', first_name: 'Ada', last_name: 'L', company_id: 'c1' },
        { id: 'u2', email: 'b@acme.com', first_name: 'Bob', last_name: null, company_id: 'c1' },
        { id: 'u3', email: 'solo@example.com', first_name: 'Sam', last_name: 'Lee', company_id: null },
        { id: 'u4', email: 'noname@example.com', first_name: null, last_name: null, company_id: null },
      ],
    });

    expect(result.summary).toEqual({
      submittedCount: 5,
      draftCount: 2,
      startedCount: 7,
      completionRate: 71.4,
      averageCompletionSeconds: 2700,
      timedSubmissionCount: 2,
    });

    expect(result.topErrors).toEqual([
      { fieldKey: 'wafer.diameter', errorMessage: 'Z error', count: 3 },
      { fieldKey: 'wafer.thickness', errorMessage: 'Required', count: 2 },
      { fieldKey: 'alpha.field', errorMessage: 'Required', count: 1 },
      { fieldKey: 'wafer.diameter', errorMessage: 'A error', count: 1 },
      { fieldKey: 'wafer.thickness', errorMessage: 'Must be positive', count: 1 },
    ]);

    expect(result.fieldErrors).toEqual([
      { fieldKey: 'wafer.diameter', count: 4, topMessage: 'Z error' },
      { fieldKey: 'wafer.thickness', count: 3, topMessage: 'Required' },
      { fieldKey: 'alpha.field', count: 1, topMessage: 'Required' },
    ]);

    expect(result.topCustomers).toEqual([
      { label: 'Acme Semi', companySlug: 'acme-semi', submissionCount: 3, lastSubmittedAt: '2026-12-14T10:00:00Z' },
      { label: 'Sam Lee', companySlug: null, submissionCount: 1, lastSubmittedAt: '2026-12-15T10:00:00Z' },
      { label: 'noname@example.com', companySlug: null, submissionCount: 1, lastSubmittedAt: '2026-12-11T10:00:00Z' },
    ]);
  });

  it('handles unknown profiles, earlier duplicate timestamps, and alphabetical tie-breaks', () => {
    const result = computeAnalytics({
      range: 'all',
      buildSheets: [
        { user_id: 'u1', company_id: 'missing', status: 'submitted', created_at: '2026-12-10T10:00:00Z', started_at: null, submitted_at: null },
        { user_id: 'u2', company_id: null, status: 'submitted', created_at: '2026-12-10T10:00:00Z', started_at: null, submitted_at: null },
        { user_id: 'u1', company_id: null, status: 'submitted', created_at: '2026-12-09T10:00:00Z', started_at: null, submitted_at: null },
      ],
      drafts: [],
      validationEvents: [
        { field_key: 'f', error_message: 'Beta' },
        { field_key: 'f', error_message: 'Alpha' },
      ],
      companies: [],
      profiles: [{ id: 'u2', email: 'a@example.com', first_name: null, last_name: null, company_id: null }],
    });

    expect(result.topErrors).toEqual([
      { fieldKey: 'f', errorMessage: 'Alpha', count: 1 },
      { fieldKey: 'f', errorMessage: 'Beta', count: 1 },
    ]);
    expect(result.fieldErrors).toEqual([{ fieldKey: 'f', count: 2, topMessage: 'Alpha' }]);
    expect(result.topCustomers).toEqual([
      { label: 'Unknown customer', companySlug: null, submissionCount: 2, lastSubmittedAt: '2026-12-10T10:00:00Z' },
      { label: 'a@example.com', companySlug: null, submissionCount: 1, lastSubmittedAt: '2026-12-10T10:00:00Z' },
    ]);
  });

  it('breaks customer ties alphabetically when counts and timestamps match', () => {
    const result = computeAnalytics({
      range: 'all',
      buildSheets: [
        { user_id: 'u2', company_id: null, status: 'submitted', created_at: '2026-12-10T10:00:00Z', started_at: null, submitted_at: null },
        { user_id: 'u1', company_id: null, status: 'submitted', created_at: '2026-12-10T10:00:00Z', started_at: null, submitted_at: null },
      ],
      drafts: [],
      validationEvents: [
        { field_key: 'b', error_message: 'Err' },
        { field_key: 'a', error_message: 'Err' },
      ],
      companies: [],
      profiles: [
        { id: 'u1', email: 'alpha@example.com', first_name: null, last_name: null, company_id: null },
        { id: 'u2', email: 'beta@example.com', first_name: null, last_name: null, company_id: null },
      ],
    });

    expect(result.topCustomers.map((c) => c.label)).toEqual(['alpha@example.com', 'beta@example.com']);
    expect(result.fieldErrors.map((f) => f.fieldKey)).toEqual(['a', 'b']);
  });
});
