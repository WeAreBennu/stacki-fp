const MAX_SEARCH_LENGTH = 200;

// Turns free text into an ILIKE pattern. The text is a bound filter value,
// never part of a PostgREST logic tree, so only LIKE wildcards need escaping.
export function buildSearchPattern(term: string): string {
  const escaped = term
    .trim()
    .slice(0, MAX_SEARCH_LENGTH)
    .replace(/[\\%_]/g, (ch) => '\\' + ch);
  return `%${escaped}%`;
}
