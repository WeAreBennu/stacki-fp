import { describe, expect, it, vi } from 'vitest';
import { flattenValidationErrors, recordValidationEvents } from '@/lib/analytics/recordValidationEvents';

describe('flattenValidationErrors', () => {
  it('returns empty for blank slugs or non-object details', () => {
    expect(flattenValidationErrors('   ', { a: 'Required' })).toEqual([]);
    expect(flattenValidationErrors('build-sheet', null)).toEqual([]);
    expect(flattenValidationErrors('build-sheet', ['x'])).toEqual([]);
  });

  it('flattens flat and sectioned error maps and ignores non-string or blank entries', () => {
    expect(
      flattenValidationErrors(' build-sheet ', {
        'step.name': ' Required ',
        '   ': 'ignored',
        empty: '   ',
        start: { qty: 'Must be positive', '': 'Section error', nested: 123 as any },
        arr: ['ignored'],
      }),
    ).toEqual([
      { form_slug: 'build-sheet', field_key: 'step.name', error_message: 'Required' },
      { form_slug: 'build-sheet', field_key: 'start.qty', error_message: 'Must be positive' },
      { form_slug: 'build-sheet', field_key: 'start', error_message: 'Section error' },
    ]);
  });
});

describe('recordValidationEvents', () => {
  it('skips inserting when there are no events', async () => {
    const from = vi.fn();
    await recordValidationEvents({ from }, 'build-sheet', {});
    expect(from).not.toHaveBeenCalled();
  });

  it('inserts flattened rows and swallows database errors or exceptions', async () => {
    const insert = vi.fn().mockResolvedValueOnce({ error: null });
    await recordValidationEvents({ from: () => ({ insert }) }, 'build-sheet', { qty: 'Required' });
    expect(insert).toHaveBeenCalledWith([{ form_slug: 'build-sheet', field_key: 'qty', error_message: 'Required' }]);

    const errSpy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    insert.mockResolvedValueOnce({ error: { message: 'db down' } });
    await recordValidationEvents({ from: () => ({ insert }) }, 'build-sheet', { qty: 'Required' });
    expect(errSpy).toHaveBeenCalledWith('Failed to record validation events:', 'db down');

    insert.mockRejectedValueOnce(new Error('boom'));
    await recordValidationEvents({ from: () => ({ insert }) }, 'build-sheet', { qty: 'Required' });
    expect(errSpy).toHaveBeenCalledWith('Failed to record validation events:', expect.any(Error));
    errSpy.mockRestore();
  });
});
