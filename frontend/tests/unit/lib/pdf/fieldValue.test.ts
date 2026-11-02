import { describe, it, expect } from 'vitest';
import { stringifyFieldValue } from '@/lib/pdf/fieldValue';

describe('stringifyFieldValue', () => {
  it('prints Yes/No for booleans', () => {
    expect(stringifyFieldValue(true)).toBe('Yes');
    expect(stringifyFieldValue(false)).toBe('No');
  });

  it('joins a plain (primitive) array with a comma', () => {
    expect(stringifyFieldValue(['Gel-Pak', 'Tape'])).toBe('Gel-Pak, Tape');
  });

  it('stringifies numbers and strings as-is', () => {
    expect(stringifyFieldValue(42)).toBe('42');
    expect(stringifyFieldValue('Ada')).toBe('Ada');
  });

  // Fixtures below mirror the real stored shapes (UnitConverter, file
  // uploads, repeatable groups) rather than plain strings, per review.

  it('formats a unit field ({ value, unit }) with its display symbol', () => {
    expect(stringifyFieldValue({ value: 5, unit: 'um' })).toBe('5 µm');
    expect(stringifyFieldValue({ value: 1.5, unit: 'mil' })).toBe('1.5 mil');
  });

  it('falls back to the raw unit code for one the catalog does not know', () => {
    expect(stringifyFieldValue({ value: 3, unit: 'furlong' })).toBe('3 furlong');
  });

  it('prints a file field by its name, not its storage path', () => {
    expect(
      stringifyFieldValue({ path: 'u1/f1/spec/drawing.pdf', name: 'drawing.pdf', size: 1024 }),
    ).toBe('drawing.pdf');
  });

  it('describes a repeatable group as numbered rows, skipping empty ones', () => {
    const rows = [
      { contact_name: 'Sarah Johnson', phone: '+1-555-0100' },
      { contact_name: '', phone: '' },
      { contact_name: 'Mike Lee', phone: '+1-555-0199' },
    ];
    expect(stringifyFieldValue(rows)).toBe(
      'Row 1: Contact name: Sarah Johnson, Phone: +1-555-0100; Row 2: Contact name: Mike Lee, Phone: +1-555-0199',
    );
  });

  it('prints (none) for a group with only empty rows', () => {
    expect(stringifyFieldValue([{ a: '', b: null }])).toBe('(none)');
  });

  it('drops a row-group toggle field from the row description', () => {
    const rows = [{ width: '1mm', width__toggles: { active: true } }];
    expect(stringifyFieldValue(rows)).toBe('Row 1: Width: 1mm');
  });

  it('formats a unit value nested inside a group row', () => {
    const rows = [{ die_thickness: { value: 200, unit: 'um' } }];
    expect(stringifyFieldValue(rows)).toBe('Row 1: Die thickness: 200 µm');
  });

  it('treats an array of unit values as a plain list, not a row group', () => {
    const measurements = [{ value: 1, unit: 'mm' }, { value: 2, unit: 'mm' }];
    expect(stringifyFieldValue(measurements)).toBe('1 mm, 2 mm');
  });

  it('treats an array of file refs as a plain list, not a row group', () => {
    const files = [
      { path: 'a/b.pdf', name: 'a.pdf' },
      { path: 'c/d.pdf', name: 'c.pdf' },
    ];
    expect(stringifyFieldValue(files)).toBe('a.pdf, c.pdf');
  });

  it('falls back to JSON for an unrecognized plain object shape', () => {
    expect(stringifyFieldValue({ foo: 'bar' })).toBe('{"foo":"bar"}');
  });
});
