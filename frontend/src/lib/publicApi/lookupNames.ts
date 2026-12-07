// The emails and companies a page of submissions points at, in two reads
// however many rows there are, so the public API can name people and
// companies instead of exposing their row ids.

import type { SupabaseClient } from '@supabase/supabase-js';
import type { ApiCompany } from './schemas';

export interface Names {
  emails: ReadonlyMap<string, string>;
  companies: ReadonlyMap<string, ApiCompany>;
}

const unique = (ids: readonly (string | null | undefined)[]) => [...new Set(ids.filter((id): id is string => !!id))];

async function readRows<T>(db: SupabaseClient, table: string, columns: string, ids: string[]): Promise<T[]> {
  if (ids.length === 0) return [];
  const { data, error } = await db.from(table).select(columns).in('id', ids);
  if (error) throw new Error(`Failed to read ${table}: ${error.message}`);
  return (data ?? []) as T[];
}

export async function lookupNames(
  db: SupabaseClient,
  { userIds, companyIds }: { userIds: readonly (string | null | undefined)[]; companyIds: readonly (string | null | undefined)[] },
): Promise<Names> {
  const [profiles, companies] = await Promise.all([
    readRows<{ id: string; email: string }>(db, 'profiles', 'id, email', unique(userIds)),
    readRows<{ id: string; slug: string; name: string }>(db, 'companies', 'id, slug, name', unique(companyIds)),
  ]);
  return {
    emails: new Map(profiles.map(({ id, email }) => [id, email])),
    companies: new Map(companies.map(({ id, slug, name }) => [id, { slug, name }])),
  };
}
