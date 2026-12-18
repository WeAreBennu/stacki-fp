import { computeAnalytics } from './aggregate';
import { rangeStartIso } from './range';
import type {
  AnalyticsData,
  AnalyticsRange,
  BuildSheetMetricRow,
  CompanyLabelRow,
  DraftMetricRow,
  ProfileLabelRow,
  ValidationEventRow,
} from './types';

type QueryResult<T> = PromiseLike<{ data: T[] | null; error: { message: string } | null }>;

interface FilterableQuery<T> extends QueryResult<T> {
  gte: (column: string, value: string) => QueryResult<T>;
  in: (column: string, values: string[]) => QueryResult<T>;
}

export interface AnalyticsDbClient {
  from: <T = any>(table: string) => {
    select: (columns: string) => FilterableQuery<T>;
  };
}

async function selectSince<T>(
  client: AnalyticsDbClient,
  table: string,
  columns: string,
  since: string | null,
): Promise<T[]> {
  const query = client.from<T>(table).select(columns);
  const { data, error } = since ? await query.gte('created_at', since) : await query;
  if (error) throw new Error(error.message);
  return data ?? [];
}

async function selectByIds<T>(
  client: AnalyticsDbClient,
  table: string,
  columns: string,
  ids: string[],
): Promise<T[]> {
  if (ids.length === 0) return [];
  const { data, error } = await client.from<T>(table).select(columns).in('id', ids);
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function loadAnalytics(
  client: AnalyticsDbClient,
  range: AnalyticsRange,
  now: Date = new Date(),
): Promise<AnalyticsData> {
  const since = rangeStartIso(range, now);
  const [buildSheets, drafts, validationEvents] = await Promise.all([
    selectSince<BuildSheetMetricRow>(
      client,
      'build_sheets',
      'user_id, company_id, status, created_at, started_at, submitted_at',
      since,
    ),
    selectSince<DraftMetricRow>(client, 'form_drafts', 'created_at', since),
    selectSince<ValidationEventRow>(client, 'form_validation_events', 'field_key, error_message', since),
  ]);

  const submitted = buildSheets.filter((row) => row.status !== 'draft');
  const userIds = [...new Set(submitted.map((row) => row.user_id))];
  const profiles = await selectByIds<ProfileLabelRow>(
    client,
    'profiles',
    'id, email, first_name, last_name, company_id',
    userIds,
  );

  const companyIds = [
    ...new Set([
      ...submitted.map((row) => row.company_id).filter((id): id is string => Boolean(id)),
      ...profiles.map((p) => p.company_id).filter((id): id is string => Boolean(id)),
    ]),
  ];
  const companies = await selectByIds<CompanyLabelRow>(client, 'companies', 'id, name, slug', companyIds);

  return computeAnalytics({ range, buildSheets, drafts, validationEvents, companies, profiles });
}
