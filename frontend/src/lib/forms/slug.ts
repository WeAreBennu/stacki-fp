// Human-readable URL slugs for forms. Page URLs never carry database ids
// (AGENTS.md): a form lives at /forms/<slug>, generated from its name once
// at creation and kept stable so shared links never break.

const MAX_LENGTH = 80;
const MAX_ATTEMPTS = 100;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function slugify(name: string): string {
  const slug = name
    .normalize('NFKD')
    .replace(/ß/g, 'ss')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_LENGTH)
    .replace(/-+$/, '');
  return slug || 'form';
}

export async function uniqueSlug(base: string, isTaken: (slug: string) => Promise<boolean>): Promise<string> {
  for (let n = 1; n <= MAX_ATTEMPTS; n++) {
    const candidate = n === 1 ? base : `${base.slice(0, MAX_LENGTH - String(n).length - 1)}-${n}`;
    if (!(await isTaken(candidate))) return candidate;
  }
  throw new Error(`No free slug for "${base}"`);
}

export function isUuid(value: string): boolean {
  return UUID.test(value);
}
