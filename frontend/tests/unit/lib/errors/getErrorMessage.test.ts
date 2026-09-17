import { describe, it, expect } from 'vitest';
import { getErrorMessage } from '@/lib/errors/getErrorMessage';

describe('getErrorMessage', () => {
  it('returns the message of an Error instance', () => {
    expect(getErrorMessage(new Error('boom'), 'fallback')).toBe('boom');
  });

  it('returns the fallback when the thrown value is not an Error', () => {
    expect(getErrorMessage('a string was thrown', 'fallback')).toBe('fallback');
  });
});
