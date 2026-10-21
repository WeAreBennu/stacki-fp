// Slug lookups for page routes (/forms/<slug>, /dev/forms/<slug>/edit).
// Pages resolve the slug server-side; access control stays in the API
// routes (ensureFormAccess), which are still keyed by id.

import { createServerClient } from '@/lib/db/supabase';

import type { FormKind } from './types';

export interface FormRoute {
  id: string;
  slug: string;
  kind: FormKind;
}

async function one<T>(query: PromiseLike<{ data: T | null; error: { message: string } | null }>): Promise<T | null> {
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return data;
}

export async function findFormBySlug(slug: string): Promise<FormRoute | null> {
  return one<FormRoute>(
    createServerClient().from('form_schemas').select('id, slug, kind').eq('slug', slug).is('deleted_at', null).maybeSingle()
  );
}

// Old id links (/forms/<uuid>) redirect to the slug URL.
export async function findSlugById(id: string): Promise<string | null> {
  const row = await one<Pick<FormRoute, 'id' | 'slug'>>(
    createServerClient().from('form_schemas').select('id, slug').eq('id', id).is('deleted_at', null).maybeSingle()
  );
  return row?.slug ?? null;
}

// Includes soft-deleted forms: the unique index covers every row.
export async function slugTaken(slug: string): Promise<boolean> {
  const row = await one<{ id: string }>(
    createServerClient().from('form_schemas').select('id').eq('slug', slug).maybeSingle()
  );
  return row !== null;
}
