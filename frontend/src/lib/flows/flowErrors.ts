// Errors raised while resolving a flow against its loaded module schemas.
export class MissingModuleError extends Error {
  constructor(public slug: string) {
    super(`Module not loaded: ${slug}`);
    this.name = 'MissingModuleError';
  }
}

export class MissingRevisionError extends Error {
  constructor(
    public slug: string,
    public revision: number,
  ) {
    super(`Module revision missing: ${slug}@${revision}`);
    this.name = 'MissingRevisionError';
  }
}
