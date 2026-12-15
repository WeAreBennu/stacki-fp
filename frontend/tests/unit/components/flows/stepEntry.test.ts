import { describe, it, expect, vi, beforeEach } from 'vitest';
import { enterStep, focusStepField, scrollToFirstInvalid, type ScrollView } from '@/components/flows/stepEntry';

type TestView = ScrollView & { scrollTo: ReturnType<typeof vi.fn<(options: ScrollToOptions) => void>> };

function view(reduced: boolean | null, innerHeight?: number): TestView {
  return {
    scrollY: 500,
    innerHeight,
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

  it('leaves the page alone when an invalid group already took focus', () => {
    const root = mount('<h2>Die info</h2><div data-invalid="true"><button>Method</button></div>');
    const win = view(false);
    enterStep(root, win);
    expect(win.scrollTo).not.toHaveBeenCalled();
  });

  it('does nothing without a view to enter', () => {
    const win = view(false);
    enterStep(null, win);
    expect(win.scrollTo).not.toHaveBeenCalled();
  });
});

describe('scrollToFirstInvalid', () => {
  const scrolled: Element[] = [];

  beforeEach(() => {
    document.body.innerHTML = '';
    scrolled.length = 0;
    Element.prototype.scrollIntoView = function (this: Element) {
      scrolled.push(this);
    };
  });

  it('focuses an invalid control that has no marked wrapper', () => {
    const root = mount('<input /><input id="bad" aria-invalid="true" />');
    scrollToFirstInvalid(root);
    expect(document.activeElement?.id).toBe('bad');
    expect(scrolled).toEqual([document.activeElement]);
  });

  it('prefers the enabled invalid control over a help button or disabled options', () => {
    const root = mount(
      '<div data-invalid="true"><button>Help</button><input disabled aria-invalid="true" />' +
        '<span tabindex="0" data-disabled aria-invalid="true"></span><input id="bad" aria-invalid="true" /></div>',
    );
    scrollToFirstInvalid(root);
    expect(document.activeElement?.id).toBe('bad');
  });

  it('focuses the first enabled control of a group, ahead of later invalid fields', () => {
    const root = mount(
      '<div data-invalid="true"><input disabled /><button id="method">Method</button></div><input aria-invalid="true" />',
    );
    scrollToFirstInvalid(root);
    expect(document.activeElement?.id).toBe('method');
    expect(scrolled).toEqual([document.activeElement]);
  });

  it('focuses the wrapper when every control inside is disabled', () => {
    const root = mount('<div id="wrap" data-invalid="true"><input disabled aria-invalid="true" /></div>');
    scrollToFirstInvalid(root);
    expect(document.activeElement?.id).toBe('wrap');
    expect(scrolled).toEqual([document.activeElement]);
  });

  it('does nothing without a container or an invalid field', () => {
    scrollToFirstInvalid(null);
    scrollToFirstInvalid(mount('<input aria-invalid="false" />'));
    expect(scrolled).toEqual([]);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('focusStepField', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });

  it('scrolls the field into the center of the viewport and focuses its input', () => {
    const root = mount('<h2>Wafer Prep</h2><div data-field-id="final_thickness"><label>Final thickness</label><input type="number" /></div>');
    const wrapper = root.querySelector('[data-field-id="final_thickness"]') as HTMLElement;
    wrapper.getBoundingClientRect = () => ({ top: 400, height: 80 }) as DOMRect;
    const win = view(false, 800);

    expect(focusStepField(root, 'final_thickness', win)).toBe(true);
    // 400 + 500 - (800 - 80) / 2 = 540
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 540, behavior: 'smooth' });
    expect(document.activeElement).toBe(wrapper.querySelector('input'));
  });

  it('falls back to top-gap scroll when innerHeight is absent and respects reduced motion', () => {
    const root = mount('<div data-field-id="note"><input /></div>');
    const wrapper = root.querySelector('[data-field-id="note"]') as HTMLElement;
    wrapper.getBoundingClientRect = () => ({ top: 100, height: 40 }) as DOMRect;
    const win = view(true);

    expect(focusStepField(root, 'note', win)).toBe(true);
    expect(win.scrollTo).toHaveBeenCalledWith({ top: 584, behavior: 'auto' });
  });

  it('focuses the field container when its control is disabled (e.g. calculated field)', () => {
    const root = mount('<div data-field-id="die_size_x"><input disabled /></div>');
    const wrapper = root.querySelector('[data-field-id="die_size_x"]') as HTMLElement;
    const win = view(false, 800);

    expect(focusStepField(root, 'die_size_x', win)).toBe(true);
    expect(wrapper.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(wrapper);
  });

  it('keeps an existing tabindex on a disabled field container', () => {
    const root = mount('<div data-field-id="die_size_x" tabindex="0"><input disabled /></div>');
    const wrapper = root.querySelector('[data-field-id="die_size_x"]') as HTMLElement;

    expect(focusStepField(root, 'die_size_x', view(false, 800))).toBe(true);
    expect(wrapper.getAttribute('tabindex')).toBe('0');
    expect(document.activeElement).toBe(wrapper);
  });

  it('returns false without scrolling when container is null or field is missing', () => {
    const root = mount('<h2>Wafer Prep</h2>');
    const win = view(false, 800);
    expect(focusStepField(null, 'final_thickness', win)).toBe(false);
    expect(focusStepField(root, 'missing_field', win)).toBe(false);
    expect(win.scrollTo).not.toHaveBeenCalled();
  });
});
