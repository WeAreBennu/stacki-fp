// Errors for form schema lookups. Routes map these to 404.

export class FormNotFoundError extends Error {
  constructor() {
    super('Form not found');
    this.name = 'FormNotFoundError';
  }
}

export class FormVersionNotFoundError extends Error {
  constructor() {
    super('Form version not found');
    this.name = 'FormVersionNotFoundError';
  }
}
