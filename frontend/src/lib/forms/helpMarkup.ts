// Parses field help text (#122) into blocks the renderer turns into React
// elements; nothing is ever set as raw HTML. Blank lines split paragraphs,
// lines starting "- " form a list, and [label](url) is a link when the url
// is https or mailto. Anything else stays plain text.

export type HelpInline = { kind: 'text'; text: string } | { kind: 'link'; text: string; href: string };
export type HelpBlock = { kind: 'paragraph'; inline: HelpInline[] } | { kind: 'list'; items: HelpInline[][] };

const LINK = /\[([^\]]+)\]\(([^)\s]+)\)/g;
const SAFE_HREF = /^(https:\/\/|mailto:)/i;

export function parseInline(text: string): HelpInline[] {
  const out: HelpInline[] = [];
  let last = 0;
  for (const match of text.matchAll(LINK)) {
    const [whole, label, href] = match;
    const start = match.index as number;
    if (start > last) out.push({ kind: 'text', text: text.slice(last, start) });
    out.push(SAFE_HREF.test(href) ? { kind: 'link', text: label, href } : { kind: 'text', text: whole });
    last = start + whole.length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out;
}

const isItem = (line: string) => line.startsWith('- ');

function blockOf(lines: string[]): HelpBlock[] {
  const blocks: HelpBlock[] = [];
  let paragraph: string[] = [];
  const flush = () => {
    if (paragraph.length > 0) blocks.push({ kind: 'paragraph', inline: parseInline(paragraph.join(' ')) });
    paragraph = [];
  };
  for (const line of lines) {
    if (!isItem(line)) {
      paragraph.push(line);
      continue;
    }
    flush();
    const previous = blocks[blocks.length - 1];
    const item = parseInline(line.slice(2).trim());
    if (previous?.kind === 'list') previous.items.push(item);
    else blocks.push({ kind: 'list', items: [item] });
  }
  flush();
  return blocks;
}

export function parseHelp(text: string): HelpBlock[] {
  return text
    .replace(/\r\n/g, '\n')
    .split(/\n\s*\n/)
    .map((chunk) => chunk.split('\n').map((line) => line.trim()).filter(Boolean))
    .filter((lines) => lines.length > 0)
    .flatMap(blockOf);
}
