import { beforeEach, describe, expect, it, vi } from 'vitest';

const { getInternalData } = vi.hoisted(() => ({ getInternalData: vi.fn() }));
vi.mock('@/lib/submissions/internalDataService', () => ({ getInternalData }));

import { findSubmissionRow, listSubmissionRows, SUMMARY_COLUMNS } from '@/lib/publicApi/submissionRows';
import { lookupNames } from '@/lib/publicApi/lookupNames';
import { listApiSubmissions } from '@/lib/publicApi/listApiSubmissions';
import { getApiSubmission } from '@/lib/publicApi/getApiSubmission';
import { builder, failed, fakeDb, ok } from './pgBuilder';
import { ROW, SUMMARY } from './fixtures';

const QUERY = { page: 2, limit: 10 };

beforeEach(() => vi.clearAllMocks());

describe('listSubmissionRows', () => {
  it('pages by updated_at then reference, with the filters it is given', async () => {
    const sheets = builder(ok([ROW], 11));
    const { db } = fakeDb({ build_sheets: sheets });
    expect(await listSubmissionRows(db, { ...QUERY, status: ['submitted'], updated_since: '2026-12-01T00:00:00Z' })).toEqual({
      rows: [ROW],
      total: 11,
    });
    expect(sheets.select).toHaveBeenCalledWith(SUMMARY_COLUMNS, { count: 'exact' });
    expect(sheets.in).toHaveBeenCalledWith('status', ['submitted']);
    expect(sheets.gte).toHaveBeenCalledWith('updated_at', '2026-12-01T00:00:00Z');
    expect(sheets.order.mock.calls).toEqual([
      ['updated_at', { ascending: true }],
      ['reference', { ascending: true }],
    ]);
    expect(sheets.range).toHaveBeenCalledWith(10, 19);
  });

  it('applies no filter it was not given, and copes with an empty answer', async () => {
    const sheets = builder({ data: null, error: null, count: null });
    expect(await listSubmissionRows(fakeDb({ build_sheets: sheets }).db, QUERY)).toEqual({ rows: [], total: 0 });
    expect(sheets.in).not.toHaveBeenCalled();
    expect(sheets.gte).not.toHaveBeenCalled();
  });

  it('throws when the database fails', async () => {
    await expect(listSubmissionRows(fakeDb({ build_sheets: builder(failed('down')) }).db, QUERY)).rejects.toThrow(
      'Failed to list submissions: down',
    );
  });
});

describe('findSubmissionRow', () => {
  it('finds a row by reference without its search text', async () => {
    const sheets = builder(ok({ ...ROW, search_text: 'x' }));
    expect(await findSubmissionRow(fakeDb({ build_sheets: sheets }).db, 'BS-1A2B3C4D')).toEqual(ROW);
    expect(sheets.eq).toHaveBeenCalledWith('reference', 'BS-1A2B3C4D');
  });

  it('answers null for an unknown reference and throws on failure', async () => {
    expect(await findSubmissionRow(fakeDb({ build_sheets: builder(ok(null)) }).db, 'x')).toBeNull();
    await expect(findSubmissionRow(fakeDb({ build_sheets: builder(failed('down')) }).db, 'x')).rejects.toThrow(
      'Failed to get submission: down',
    );
  });
});

describe('lookupNames', () => {
  it('reads each distinct profile and company once', async () => {
    const profiles = builder(ok([{ id: 'user-1', email: 'buyer@acme.example' }]));
    const companies = builder(ok([{ id: 'company-1', slug: 'acme-inc', name: 'Acme Inc' }]));
    const names = await lookupNames(fakeDb({ profiles, companies }).db, {
      userIds: ['user-1', 'user-1', null],
      companyIds: ['company-1', undefined],
    });
    expect(profiles.in).toHaveBeenCalledWith('id', ['user-1']);
    expect(names.emails.get('user-1')).toBe('buyer@acme.example');
    expect(names.companies.get('company-1')).toEqual({ slug: 'acme-inc', name: 'Acme Inc' });
  });

  it('skips the reads when there is nothing to look up, and throws on failure', async () => {
    const { db, from } = fakeDb({ profiles: builder(failed('down')), companies: builder(ok(null)) });
    expect(await lookupNames(db, { userIds: [], companyIds: [] })).toEqual({ emails: new Map(), companies: new Map() });
    expect(from).not.toHaveBeenCalled();
    expect((await lookupNames(db, { userIds: [], companyIds: ['c'] })).companies.size).toBe(0);
    await expect(lookupNames(db, { userIds: ['u'], companyIds: [] })).rejects.toThrow('Failed to read profiles: down');
  });
});

const namesTables = () => ({
  profiles: builder(ok([{ id: 'user-1', email: 'buyer@acme.example' }])),
  companies: builder(ok([{ id: 'company-1', slug: 'acme-inc', name: 'Acme Inc' }])),
});

describe('listApiSubmissions', () => {
  it('answers one page in the public shape', async () => {
    const { db } = fakeDb({ build_sheets: builder(ok([ROW], 11)), ...namesTables() });
    expect(await listApiSubmissions(db, QUERY)).toEqual({ data: [SUMMARY], page: 2, limit: 10, total: 11, total_pages: 2 });
  });
});

describe('getApiSubmission', () => {
  it('answers the staff view with the internal answers', async () => {
    getInternalData.mockResolvedValue({ data: { start: {} }, version: 1 });
    const { db } = fakeDb({ build_sheets: builder(ok(ROW)), ...namesTables() });
    const result = await getApiSubmission(db, 'BS-1A2B3C4D');
    expect(getInternalData).toHaveBeenCalledWith(db, 'row-uuid');
    expect(result).toMatchObject({ reference: 'BS-1A2B3C4D', internal_data: { start: {} }, submitted_by: 'buyer@acme.example' });
  });

  it('answers null for an unknown reference', async () => {
    expect(await getApiSubmission(fakeDb({ build_sheets: builder(ok(null)) }).db, 'x')).toBeNull();
    expect(getInternalData).not.toHaveBeenCalled();
  });
});
