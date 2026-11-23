import { describe, it, expect, vi, beforeEach } from 'vitest';
import { enterStep, type ScrollView } from '@/components/flows/stepEntry';

type TestView = ScrollView & { scrollTo: ReturnType<typeof vi.fn<(options: ScrollToOptions) => void>> };

function view(reduced: boolean | null): TestView {
  return {
    scrollY: 500,
    scrollTo: vi.fn<(options: ScrollToOptions) => void>(),
    matchMedia: reduced === null ? undefined : () => ({ matches: reduced }) as MediaQueryList,
  };
}

function mount(html: string): HTMLElement {
  document.body.innerHTML = `<div id="root">${html}</div>`;
  return document.getElementById('root') as HTMLElement;
}

// jsdom has no layout: pin the element's viewport offset.
function placeAt(element: Element, top: number): void {
  element.getBoundingClientRect = () => ({ top }) as DOMRect;
}

describe('enterStep', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('moves focus to the heading and makes it focusable without a tab stop', () => {
    const root = mount('<h2>Die info</h2><input />');
    enterStep(root, view(false));
    const heading = root.querySelector('h2') as HTMLElement;
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(heading);
  });

  it('scrolls smoothly so the heading sits near the top of the window', () => {
    const root = mount('<h2>Die info</h2>');
    placeAt(root.querySelector('h2') as Element, 1200);
    const win = view(false);
    enterStep(root, win);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 1684, behavior: 'smooth' });
  });

  it('jumps without animation when reduced motion is preferred', () => {
    const root = mount('<h2>Die info</h2>');
    placeAt(root.querySelector('h2') as Element, 100);
    const win = view(true);
    enterStep(root, win);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 584, behavior: 'auto' });
  });

  it('treats a browser without matchMedia as preferring smooth scroll', () => {
    const root = mount('<h2>Die info</h2>');
    const win = view(null);
    enterStep(root, win);
    expect(win.scrollTo).toHaveBeenCalledWith(expect.objectContaining({ behavior: 'smooth' }));
  });

  it('never scrolls above the top of the page', () => {
    const root = mount('<h2>Die info</h2>');
    placeAt(root.querySelector('h2') as Element, -900);
    const win = view(false);
    enterStep(root, win);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 0, behavior: 'smooth' });
  });

  it('falls back to the legend when the view has no heading (the services step)', () => {
    const root = mount('<fieldset><legend>Services</legend></fieldset>');
    enterStep(root, view(false));
    expect(document.activeElement).toBe(root.querySelector('legend'));
  });

  it('keeps an existing tabindex on the heading', () => {
    const root = mount('<h2 tabindex="0">Die info</h2>');
    enterStep(root, view(false));
    expect(root.querySelector('h2')?.getAttribute('tabindex')).toBe('0');
  });

  it('scrolls to the view itself when it has nothing to focus', () => {
    const root = mount('<p>Nothing to fill in here.</p>');
    placeAt(root, 40);
    const win = view(false);
    enterStep(root, win);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 524, behavior: 'smooth' });
  });

  it('leaves the page alone when an invalid field already took focus', () => {
    const root = mount('<h2>Die info</h2><input aria-invalid="true" />');
    const win = view(false);
    enterStep(root, win);
    expect(win.scrollTo).not.toHaveBeenCalled();
    expect(root.querySelector('h2')?.hasAttribute('tabindex')).toBe(false);
  });

  it('does nothing without a view to enter', () => {
    const win = view(false);
    enterStep(null, win);
    expect(win.scrollTo).not.toHaveBeenCalled();
  });
});
