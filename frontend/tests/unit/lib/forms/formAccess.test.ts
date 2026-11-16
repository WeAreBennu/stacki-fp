import { describe, it, expect } from 'vitest';
import { canFillForm, formAccessError } from '@/lib/forms/formAccess';

describe('canFillForm', () => {
  it.each([
    ['client', 'flow', true],
    ['client', 'module', false],
    ['client', 'form', false],
    ['client', undefined, false],
    ['admin', 'module', true],
    ['admin', 'form', true],
    ['developer', 'flow', true],
    ['developer', undefined, true],
  ] as const)('%s on a %s row: %s', (role, kind, expected) => {
    expect(canFillForm(role, kind)).toBe(expected);
  });
});

describe('formAccessError', () => {
  it('is null when the role may fill the row', () => {
    expect(formAccessError('client', 'flow')).toBeNull();
  });

  it('is a JSON 403 when it may not', async () => {
    const response = formAccessError('client', 'module') as Response;
    expect(response.status).toBe(403);
    expect(response.headers.get('Content-Type')).toBe('application/json');
    expect(await response.json()).toEqual({ error: 'You do not have access to this form' });
  });
});
