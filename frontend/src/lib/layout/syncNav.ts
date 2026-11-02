// The header is kept across tab changes, so the server-rendered current
// link would stay on the page you left. This moves the mark to the link
// that matches the new path.

import { isCurrent } from '@/lib/layout/nav';

const CURRENT = ['border-band-foreground', 'font-semibold', 'text-band-foreground'];
const IDLE = ['border-transparent', 'text-band-muted'];

export function syncNav(root: ParentNode, pathname: string): void {
  const nav = root.querySelector('nav[aria-label="Site"]');
  if (!nav) return;
  nav.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((link) => {
    // The a[href] selector guarantees the attribute is there.
    const on = isCurrent(link.getAttribute('href') as string, pathname);
    if (on) link.setAttribute('aria-current', 'page');
    else link.removeAttribute('aria-current');
    for (const name of CURRENT) link.classList.toggle(name, on);
    for (const name of IDLE) link.classList.toggle(name, !on);
  });
}
