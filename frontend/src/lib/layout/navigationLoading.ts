import { hasPageCache, pageCacheKey } from '@/lib/layout/pageCache';

// Routes whose first HTML is a server-island shell. The skeleton for each
// one lives in a template in the layout.
const TEMPLATE_ID: Record<string, string> = {
  '/admin': 'skeleton-dashboard',
  '/admin/submissions': 'skeleton-submissions',
  '/admin/users': 'skeleton-users',
  '/admin/audit': 'skeleton-audit',
  '/dev/forms': 'skeleton-forms',
  '/forms': 'skeleton-build-sheets',
};

export function isCachedNavigation(url: URL): boolean {
  return hasPageCache(pageCacheKey(url.pathname, url.search));
}

export function markCachedPage(doc: Document, url: URL): void {
  if (isCachedNavigation(url)) doc.documentElement.setAttribute('data-cached-page', '');
}

// Puts the destination skeleton on screen before the next document arrives.
// Returns the outlet's previous HTML so a failed navigation can put it back.
// A cached destination is left alone: its data is already on hand.
export function paintSkeleton(doc: Document, url: URL): string | null {
  if (isCachedNavigation(url)) return null;
  const templateId = TEMPLATE_ID[url.pathname];
  if (!templateId) return null;
  const outlet = doc.getElementById('page-outlet');
  const template = doc.getElementById(templateId);
  if (!outlet || !(template instanceof HTMLTemplateElement)) return null;
  const previous = outlet.innerHTML;
  outlet.replaceChildren(template.content.cloneNode(true));
  return previous;
}

export function restoreOutlet(outlet: HTMLElement, html: string): void {
  outlet.innerHTML = html;
}
