import { describe, it, expect, beforeEach } from 'vitest';
import { clearPageCache, writePageCache, pageCacheKey } from '@/lib/layout/pageCache';
import { isCachedNavigation, markCachedPage, paintSkeleton, restoreOutlet } from '@/lib/layout/navigationLoading';

describe('navigation loading', () => {
  beforeEach(() => {
    clearPageCache();
    document.body.innerHTML = '';
    document.documentElement.removeAttribute('data-cached-page');
  });

  it('paints the submissions skeleton while that view has not loaded', () => {
    document.body.innerHTML = `
      <div id="page-outlet"><p>Dashboard</p></div>
      <template id="skeleton-submissions"><p>Loading submissions...</p></template>
    `;
    const previous = paintSkeleton(document, new URL('http://localhost/admin/submissions'));
    expect(previous).toContain('Dashboard');
    expect(document.getElementById('page-outlet')?.textContent).toContain('Loading submissions...');
  });

  it('leaves the current page in place when the destination is cached', () => {
    writePageCache(pageCacheKey('/admin/submissions', ''), { submissions: [] });
    document.body.innerHTML = `
      <div id="page-outlet"><p>Dashboard</p></div>
      <template id="skeleton-submissions"><p>Loading submissions...</p></template>
    `;
    const url = new URL('http://localhost/admin/submissions');
    expect(isCachedNavigation(url)).toBe(true);
    expect(paintSkeleton(document, url)).toBeNull();
    expect(document.getElementById('page-outlet')?.textContent).toContain('Dashboard');

    markCachedPage(document, url);
    expect(document.documentElement.getAttribute('data-cached-page')).toBe('');
  });

  it('does not mark a page that is not cached', () => {
    markCachedPage(document, new URL('http://localhost/admin/submissions'));
    expect(document.documentElement.hasAttribute('data-cached-page')).toBe(false);
  });

  it('paints nothing for a route that has no skeleton', () => {
    document.body.innerHTML = '<div id="page-outlet"><p>Dashboard</p></div>';
    expect(paintSkeleton(document, new URL('http://localhost/profile'))).toBeNull();
    expect(document.getElementById('page-outlet')?.textContent).toContain('Dashboard');
  });

  it('paints nothing when the layout has no outlet or no skeleton template', () => {
    const url = new URL('http://localhost/admin/submissions');
    document.body.innerHTML = '<template id="skeleton-submissions"><p>Loading submissions...</p></template>';
    expect(paintSkeleton(document, url)).toBeNull();

    document.body.innerHTML = '<div id="page-outlet"><p>Dashboard</p></div><div id="skeleton-submissions"></div>';
    expect(paintSkeleton(document, url)).toBeNull();
    expect(document.getElementById('page-outlet')?.textContent).toContain('Dashboard');
  });

  it('puts the previous page back after a failed navigation', () => {
    document.body.innerHTML = '<div id="page-outlet"><p>Loading submissions...</p></div>';
    const outlet = document.getElementById('page-outlet');
    expect(outlet).not.toBeNull();
    restoreOutlet(outlet as HTMLElement, '<p>Dashboard</p>');
    expect(outlet?.textContent).toContain('Dashboard');
  });
});
