import { describe, it, expect, beforeEach } from 'vitest';
import { enterStep, focusStepField, scrollToFirstInvalid, type ScrollView } from '@/components/flows/stepEntry';

function view(reduced: boolean | null): ScrollView {
  return {
    innerHeight: 800,
    matchMedia: reduced === null ? undefined : () => ({ matches: reduced }) as MediaQueryList,
  };
}

// jsdom has no layout: records what is scrolled to, and how.
const scrolled: [Element, ScrollIntoViewOptions][] = [];

beforeEach(() => {
  document.body.innerHTML = '';
  scrolled.length = 0;
  Element.prototype.scrollIntoView = function (this: Element, options) {
    scrolled.push([this, options as ScrollIntoViewOptions]);
  };
});

function mount(html: string): HTMLElement {
  document.body.innerHTML = `<div id="root">${html}</div>`;
  return document.getElementById('root') as HTMLElement;
}

describe('enterStep', () => {
  it('moves focus to the heading and makes it focusable without a tab stop', () => {
    const root = mount('<h2>Die info</h2><input />');
    enterStep(root, view(false));
    const heading = root.querySelector('h2') as HTMLElement;
    expect(heading.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(heading);
  });

  it.each([
    ['smoothly', false, 'smooth'],
    ['without animation when reduced motion is preferred', true, 'auto'],
    ['smoothly in a browser without matchMedia', null, 'smooth'],
  ])('scrolls the heading to the top %s', (_, reduced, behavior) => {
    const root = mount('<h2>Die info</h2>');
    enterStep(root, view(reduced));
    expect(scrolled).toEqual([[root.querySelector('h2'), { block: 'start', behavior }]]);
  });

  it('still moves focus where scrollIntoView is missing', () => {
    Element.prototype.scrollIntoView = undefined as unknown as Element['scrollIntoView'];
    const root = mount('<h2>Die info</h2><div data-field-id="note"><input /></div>');
    enterStep(root, view(false));
    expect(document.activeElement).toBe(root.querySelector('h2'));
    focusStepField(root, 'note', view(false));
    expect(document.activeElement).toBe(root.querySelector('input'));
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
    enterStep(root, view(false));
    expect(scrolled).toEqual([[root, { block: 'start', behavior: 'smooth' }]]);
  });

  it('leaves the page alone when an invalid field already took focus', () => {
    const root = mount('<h2>Die info</h2><input aria-invalid="true" />');
    enterStep(root, view(false));
    expect(scrolled).toEqual([]);
    expect(root.querySelector('h2')?.hasAttribute('tabindex')).toBe(false);
  });

  it('leaves the page alone when an invalid group already took focus', () => {
    const root = mount('<h2>Die info</h2><div data-invalid="true"><button>Method</button></div>');
    enterStep(root, view(false));
    expect(scrolled).toEqual([]);
  });

  it('does nothing without a view to enter', () => {
    enterStep(null, view(false));
    expect(scrolled).toEqual([]);
  });
});

describe('scrollToFirstInvalid', () => {
  it('focuses an invalid control that has no marked wrapper', () => {
    const root = mount('<input /><input id="bad" aria-invalid="true" />');
    scrollToFirstInvalid(root);
    expect(document.activeElement?.id).toBe('bad');
    expect(scrolled).toEqual([[document.activeElement, { block: 'center' }]]);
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
    expect(scrolled).toEqual([[document.activeElement, { block: 'center' }]]);
  });

  it('focuses the wrapper when every control inside is disabled', () => {
    const root = mount('<div id="wrap" data-invalid="true"><input disabled aria-invalid="true" /></div>');
    scrollToFirstInvalid(root);
    expect(document.activeElement?.id).toBe('wrap');
    expect(scrolled).toEqual([[document.activeElement, { block: 'center' }]]);
  });

  it('does nothing without a container or an invalid field', () => {
    scrollToFirstInvalid(null);
    scrollToFirstInvalid(mount('<input aria-invalid="false" />'));
    expect(scrolled).toEqual([]);
    expect(document.activeElement).toBe(document.body);
  });
});

describe('focusStepField', () => {
  it.each([
    ['a field that fits in the center', 80, 'center'],
    ['a field taller than the window from its top', 900, 'start'],
  ])('shows %s and focuses its input', (_, height, block) => {
    const root = mount('<h2>Wafer Prep</h2><div data-field-id="final_thickness"><label>Final thickness</label><input type="number" /></div>');
    const wrapper = root.querySelector('[data-field-id="final_thickness"]') as HTMLElement;
    wrapper.getBoundingClientRect = () => ({ height }) as DOMRect;

    expect(focusStepField(root, 'final_thickness', view(true))).toBe(true);
    expect(scrolled).toEqual([[wrapper, { block, behavior: 'auto' }]]);
    expect(document.activeElement).toBe(wrapper.querySelector('input'));
  });

  it('focuses the field container when its control is disabled (e.g. calculated field)', () => {
    const root = mount('<div data-field-id="die_size_x"><input disabled /></div>');
    const wrapper = root.querySelector('[data-field-id="die_size_x"]') as HTMLElement;

    expect(focusStepField(root, 'die_size_x', view(false))).toBe(true);
    expect(wrapper.getAttribute('tabindex')).toBe('-1');
    expect(document.activeElement).toBe(wrapper);
  });

  it('keeps an existing tabindex on a disabled field container', () => {
    const root = mount('<div data-field-id="die_size_x" tabindex="0"><input disabled /></div>');
    const wrapper = root.querySelector('[data-field-id="die_size_x"]') as HTMLElement;

    expect(focusStepField(root, 'die_size_x', view(false))).toBe(true);
    expect(wrapper.getAttribute('tabindex')).toBe('0');
    expect(document.activeElement).toBe(wrapper);
  });

  it('returns false without scrolling when container is null or field is missing', () => {
    const root = mount('<h2>Wafer Prep</h2>');
    const win = view(false);
    expect(focusStepField(null, 'final_thickness', win)).toBe(false);
    expect(focusStepField(root, 'missing_field', win)).toBe(false);
    expect(scrolled).toEqual([]);
  });
});
