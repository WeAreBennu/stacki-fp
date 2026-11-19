import { describe, it, expect } from 'vitest';
import { parseHelp, parseInline } from '@/lib/forms/helpMarkup';

describe('parseHelp', () => {
  it('splits paragraphs on blank lines and joins wrapped lines', () => {
    expect(parseHelp('QP standard lead finish is\nmatte tin.\n\nOnly change it if needed.')).toEqual([
      { kind: 'paragraph', inline: [{ kind: 'text', text: 'QP standard lead finish is matte tin.' }] },
      { kind: 'paragraph', inline: [{ kind: 'text', text: 'Only change it if needed.' }] },
    ]);
  });

  it('turns "- " lines into a list, also right after a paragraph line', () => {
    expect(parseHelp('Street width is:\n- at least 45 um\n- the saw cut\r\n\nDone')).toEqual([
      { kind: 'paragraph', inline: [{ kind: 'text', text: 'Street width is:' }] },
      { kind: 'list', items: [[{ kind: 'text', text: 'at least 45 um' }], [{ kind: 'text', text: 'the saw cut' }]] },
      { kind: 'paragraph', inline: [{ kind: 'text', text: 'Done' }] },
    ]);
  });

  it('returns nothing for blank text', () => {
    expect(parseHelp('  \n\n ')).toEqual([]);
  });
});

describe('parseInline', () => {
  it('makes https and mailto links and keeps other links as text', () => {
    expect(parseInline('See [the guide](https://qp.example/guide) or [mail](mailto:qp@example.com) not [x](javascript:alert(1))')).toEqual([
      { kind: 'text', text: 'See ' },
      { kind: 'link', text: 'the guide', href: 'https://qp.example/guide' },
      { kind: 'text', text: ' or ' },
      { kind: 'link', text: 'mail', href: 'mailto:qp@example.com' },
      { kind: 'text', text: ' not ' },
      { kind: 'text', text: '[x](javascript:alert(1)' },
      { kind: 'text', text: ')' },
    ]);
  });

  it('returns a link alone without empty text around it', () => {
    expect(parseInline('[Guide](https://a.b)')).toEqual([{ kind: 'link', text: 'Guide', href: 'https://a.b' }]);
  });
});
