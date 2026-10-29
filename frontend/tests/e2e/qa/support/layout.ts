// Layout checks shared by the page baseline and the QA Map specs.

import type { Locator, Page } from '@playwright/test';

export interface EmptyBand {
  top: number;
  bottom: number;
  left: number;
  right: number;
  between: string;
}

// Horizontal rules (a top or bottom border, or an <hr>) that stack with
// nothing between them: two rules 4-64px apart with no text, control or
// image in the band they enclose. Boxes (inputs, cards) are not rules: an
// element with a left or right border is skipped. Rules closer than 4px
// read as one thick rule and are not reported.
export async function emptySeparatorBands(scope: Locator): Promise<EmptyBand[]> {
  return scope.evaluate((root) => {
    type Rule = { y: number; left: number; right: number; who: string };
    const rules: Rule[] = [];
    const visible = (el: Element) => {
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return s.visibility !== 'hidden' && s.display !== 'none' && Number(s.opacity) > 0 && r.width > 0;
    };
    const describe = (el: Element) =>
      `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}.${[...el.classList].slice(0, 3).join('.')}`;

    for (const el of [root, ...root.querySelectorAll('*')]) {
      if (!visible(el)) continue;
      const s = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      if (r.width < 120) continue;
      if (el.tagName === 'HR') {
        rules.push({ y: r.top, left: r.left, right: r.right, who: describe(el) });
        continue;
      }
      const side = (name: string) =>
        parseFloat(s.getPropertyValue(`border-${name}-width`)) > 0 &&
        s.getPropertyValue(`border-${name}-style`) !== 'none';
      if (side('left') || side('right')) continue;
      if (side('top')) rules.push({ y: r.top, left: r.left, right: r.right, who: describe(el) });
      if (side('bottom')) rules.push({ y: r.bottom, left: r.left, right: r.right, who: describe(el) });
    }

    // Everything that counts as content in a band.
    const content: DOMRect[] = [];
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      if (!n.textContent?.trim() || !n.parentElement || !visible(n.parentElement)) continue;
      const range = document.createRange();
      range.selectNodeContents(n);
      content.push(...range.getClientRects());
    }
    for (const el of root.querySelectorAll('input, textarea, select, button, img, svg, canvas, video, [role]')) {
      if (visible(el)) content.push(el.getBoundingClientRect());
    }

    rules.sort((a, b) => a.y - b.y);
    const bands = [];
    for (let i = 0; i < rules.length; i++) {
      for (let j = i + 1; j < rules.length; j++) {
        const [a, b] = [rules[i], rules[j]];
        const gap = b.y - a.y;
        if (gap < 4) continue;
        if (gap > 64) break;
        const left = Math.max(a.left, b.left);
        const right = Math.min(a.right, b.right);
        if (right - left < 120) continue;
        const filled = content.some(
          (c) => c.bottom > a.y + 1 && c.top < b.y - 1 && c.right > left && c.left < right && c.height > 0,
        );
        if (!filled) {
          bands.push({ top: Math.round(a.y), bottom: Math.round(b.y), left: Math.round(left), right: Math.round(right), between: `${a.who} / ${b.who}` });
        }
        break;
      }
    }
    return bands;
  });
}

// True if the page scrolls sideways.
export async function scrollsSideways(page: Page): Promise<boolean> {
  return page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1);
}

// A UUID shown as text, the way an id leaks into the UI.
export const UUID = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i;
