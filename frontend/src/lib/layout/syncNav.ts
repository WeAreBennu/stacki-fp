// The header is kept across tab changes, so the server-rendered current
// link would stay on the page you left. This moves the mark to the link
// that matches the new path. The My account link (data-account-link) sits
// outside the site nav and is styled from aria-current alone.

import { isCurrent } from '@/lib/layout/nav';

const CURRENT = ['border-band-foreground', 'font-semibold', 'text-band-foreground'];
const IDLE = ['border-transparent', 'text-band-muted'];

// The a[href] selector guarantees the attribute is there.
const isOn = (link: HTMLAnchorElement, pathname: string) => isCurrent(link.getAttribute('href') as string, pathname);

function markCurrent(link: HTMLAnchorElement, on: boolean): void {
  if (on) link.setAttribute('aria-current', 'page');
  else link.removeAttribute('aria-current');
}

export function syncNav(root: ParentNode, pathname: string): void {
  root.querySelectorAll<HTMLAnchorElement>('a[href][data-account-link]').forEach((link) => markCurrent(link, isOn(link, pathname)));
  const nav = root.querySelector('nav[aria-label="Site"]');
  if (!nav) return;
  nav.querySelectorAll<HTMLAnchorElement>('a[href]').forEach((link) => {
    const on = isOn(link, pathname);
    markCurrent(link, on);
    for (const name of CURRENT) link.classList.toggle(name, on);
    for (const name of IDLE) link.classList.toggle(name, !on);
  });
}
