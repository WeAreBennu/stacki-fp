// Flow service: reads the build sheet flow row, module ids and the module
// revisions a draft is pinned to.
import { createServerClient } from '@/lib/db/supabase';
import { toFormSchema } from '@/lib/forms/formService';
import { getFormSchemaVersion } from '@/lib/forms/formSchemaVersions';
import type { FormSchema } from '@/lib/forms/types';
import type { ModulePins, ModuleSchemas } from '@/lib/flows/types';
import { MissingModuleError, MissingRevisionError } from '@/lib/flows/flowErrors';

const supabase = createServerClient();

export async function getFlowForm(slug = 'build-sheet'): Promise<FormSchema | null> {
  const { data, error } = await supabase
    .from('form_schemas')
    .select('*')
    .eq('slug', slug)
    .eq('kind', 'flow')
    .is('deleted_at', null)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  return data ? toFormSchema(data) : null;
}

// Maps each live module slug to its form id. Any missing slug is an error.
export async function moduleIdsBySlug(slugs: string[]): Promise<Record<string, string>> {
  const { data, error } = await supabase
    .from('form_schemas')
    .select('id, slug')
    .eq('kind', 'module')
    .is('deleted_at', null)
    .in('slug', slugs);

  if (error) {
    throw new Error(error.message);
  }

  const ids: Record<string, string> = {};
  for (const row of data ?? []) {
    ids[row.slug] = row.id;
  }
  for (const slug of slugs) {
    if (!ids[slug]) {
      throw new MissingModuleError(slug);
    }
  }
  return ids;
}

// The highest revision per module slug. A module with no revisions cannot be pinned.
export async function latestModuleRevisions(slugs: string[]): Promise<ModulePins> {
  const ids = await moduleIdsBySlug(slugs);
  const slugById = new Map(Object.entries(ids).map(([slug, id]) => [id, slug]));

  const { data, error } = await supabase
    .from('form_schema_versions')
    .select('form_schema_id, revision')
    .in('form_schema_id', Object.values(ids));

  if (error) {
    throw new Error(error.message);
  }

  const pins: ModulePins = {};
  for (const row of data ?? []) {
    const slug = slugById.get(row.form_schema_id);
    if (slug) {
      pins[slug] = Math.max(pins[slug] ?? 0, row.revision);
    }
  }
  for (const slug of slugs) {
    if (pins[slug] === undefined) {
      throw new MissingRevisionError(slug, 0);
    }
  }
  return pins;
}

// Loads the pinned revision of every module. A pinned module that is no
// longer live, or whose revision is gone, fails with MissingRevisionError.
export async function loadPinnedModules(pins: ModulePins): Promise<ModuleSchemas> {
  let ids: Record<string, string>;
  try {
    ids = await moduleIdsBySlug(Object.keys(pins));
  } catch (error) {
    if (error instanceof MissingModuleError) {
      throw new MissingRevisionError(error.slug, pins[error.slug]);
    }
    throw error;
  }

  const modules: ModuleSchemas = {};
  for (const [slug, revision] of Object.entries(pins)) {
    const version = await getFormSchemaVersion(ids[slug], revision);
    if (!version) {
      throw new MissingRevisionError(slug, revision);
    }
    modules[slug] = { slug, name: version.name, revision, steps: version.steps };
  }
  return modules;
}
