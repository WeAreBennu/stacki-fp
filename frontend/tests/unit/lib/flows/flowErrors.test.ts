// Tests for the flow resolution error classes: message, name and slug fields.
import { describe, it, expect } from 'vitest';
import { MissingModuleError, MissingRevisionError } from '@/lib/flows/flowErrors';

describe('MissingModuleError', () => {
  it('carries the slug and a clear message', () => {
    const error = new MissingModuleError('marking');
    expect(error).toBeInstanceOf(Error);
    expect(error.slug).toBe('marking');
    expect(error.message).toBe('Module not loaded: marking');
    expect(error.name).toBe('MissingModuleError');
  });
});

describe('MissingRevisionError', () => {
  it('carries the slug and revision with a clear message', () => {
    const error = new MissingRevisionError('marking', 3);
    expect(error).toBeInstanceOf(Error);
    expect(error.slug).toBe('marking');
    expect(error.revision).toBe(3);
    expect(error.message).toBe('Module revision missing: marking@3');
    expect(error.name).toBe('MissingRevisionError');
  });
});
