import { describe, it, expect } from 'vitest';
import { createFormSchemaInput, HELP_IMAGE_MAX_CHARS } from '@/lib/forms/validation';

const build = (field: Record<string, unknown>, step: Record<string, unknown> = {}) =>
  createFormSchemaInput.safeParse({ name: 'Form', steps: [{ id: 's1', title: 'Step', fields: [field], ...step }] });

const png = 'data:image/png;base64,iVBORw0KGgo=';

describe('createFormSchemaInput field help (#122)', () => {
  it('accepts help text, an image with alt text, an info block and "not sure"', () => {
    const field = { id: 'pad', type: 'number', label: 'Pad', allowUnsure: true, help: { text: 'See:\n- x', image: { src: png, alt: 'Pad diagram' } } };
    expect(build(field).success).toBe(true);
    expect(build({ id: 'note', type: 'info', label: 'Lead finish', help: { text: 'QP standard' } }).success).toBe(true);
    expect(build({ id: 'a', type: 'text', label: 'A' }, { help: { image: { src: png, alt: 'Index diagram' } } }).success).toBe(true);
  });

  it('requires alt text for an image', () => {
    expect(build({ id: 'a', type: 'text', label: 'A', help: { image: { src: png, alt: ' ' } } }).success).toBe(false);
  });

  it('refuses an image that is not an image data URL or is too large', () => {
    const image = (src: string) => ({ id: 'a', type: 'text', label: 'A', help: { image: { src, alt: 'x' } } });
    expect(build(image('https://evil.example/x.png')).success).toBe(false);
    expect(build(image('data:text/html;base64,PHNjcmlwdD4=')).success).toBe(false);
    expect(build(image(`data:image/png;base64,${'A'.repeat(HELP_IMAGE_MAX_CHARS)}`)).success).toBe(false);
  });

  it('refuses info blocks and "not sure" inside a group', () => {
    const group = (child: Record<string, unknown>) => ({ id: 'rows', type: 'group', label: 'Rows', children: [child] });
    expect(build(group({ id: 'i', type: 'info', label: 'I' })).success).toBe(false);
    expect(build(group({ id: 'x', type: 'text', label: 'X', allowUnsure: true })).success).toBe(false);
    expect(build(group({ id: 'x', type: 'text', label: 'X' })).success).toBe(true);
  });
});
