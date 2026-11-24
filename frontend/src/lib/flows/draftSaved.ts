// The "draft saved" flag Save Draft puts on the page it leaves for, so that
// page can confirm the save. It is a fixed query value, never an id.

const PARAM = 'saved';
const VALUE = 'draft';

export function draftSavedHref(path: string): string {
  return `${path}?${PARAM}=${VALUE}`;
}

export function isDraftSaved(search: string): boolean {
  return new URLSearchParams(search).get(PARAM) === VALUE;
}

// The address without the flag, so a reload does not confirm the save again.
export function withoutDraftSaved(pathname: string, search: string, hash: string): string {
  const params = new URLSearchParams(search);
  params.delete(PARAM);
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ''}${hash}`;
}
