// Resolves the [slug] param of /forms/<slug> and /dev/forms/<slug>/edit.
// An old id link (/forms/<uuid>) is redirected to its slug URL rather than
// rendered, so ids never stay in the address bar.

import { findFormBySlug, findSlugById } from './formRoutes';
import { isUuid } from './slug';
import type { FormKind } from './types';

export type FormRouteResult =
  | { kind: 'found'; id: string; slug: string; formKind: FormKind }
  | { kind: 'redirect'; slug: string }
  | { kind: 'not-found' };

const SLUG = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export async function resolveFormRoute(param: string): Promise<FormRouteResult> {
  if (isUuid(param)) {
    const slug = await findSlugById(param);
    return slug ? { kind: 'redirect', slug } : { kind: 'not-found' };
  }
  if (!SLUG.test(param)) return { kind: 'not-found' };

  const form = await findFormBySlug(param);
  return form
    ? { kind: 'found', id: form.id, slug: form.slug, formKind: form.kind }
    : { kind: 'not-found' };
}
