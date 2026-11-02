// Session cache of a page's already loaded data. A view transition can
// then draw that page directly. The first load of a view still waits.

const pages = new Map<string, unknown>();

export function pageCacheKey(pathname: string, search: string): string {
  return pathname + search;
}

export function hasPageCache(key: string): boolean {
  return pages.has(key);
}

export function readPageCache<T>(key: string): T | undefined {
  return pages.get(key) as T | undefined;
}

export function writePageCache<T>(key: string, value: T): void {
  pages.set(key, value);
}

export function clearPageCache(): void {
  pages.clear();
}
