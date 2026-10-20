// Field utilities tests
// Test ID generation functions

import { describe, it, expect } from 'vitest';
import {
  generateFieldId,
  generateUniqueId,
  uniqueFieldId,
  collectFieldIds,
  createNewField,
  isCheckboxGroup,
} from '@/lib/forms/fieldUtils';

describe('generateFieldId', () => {
  it('converts label to snake_case', () => {
    expect(generateFieldId('Company Name')).toBe('company_name');
    expect(generateFieldId('Email Address')).toBe('email_address');
    expect(generateFieldId('Phone Number')).toBe('phone_number');
  });

  it('removes special characters', () => {
    expect(generateFieldId('First & Last Name')).toBe('first_last_name');
    expect(generateFieldId('Cost ($)')).toBe('cost');
    expect(generateFieldId('Date/Time')).toBe('date_time');
  });

  it('handles multiple spaces', () => {
    expect(generateFieldId('Multiple   Spaces')).toBe('multiple_spaces');
    expect(generateFieldId('  Leading Trailing  ')).toBe('leading_trailing');
  });

  it('handles numbers', () => {
    expect(generateFieldId('Field 123')).toBe('field_123');
    expect(generateFieldId('2024 Revenue')).toBe('2024_revenue');
  });

  it('returns "field" for empty or invalid input', () => {
    expect(generateFieldId('')).toBe('field');
    expect(generateFieldId('   ')).toBe('field');
    expect(generateFieldId('!!!')).toBe('field');
  });

  it('handles consecutive underscores', () => {
    expect(generateFieldId('Field___Name')).toBe('field_name');
    expect(generateFieldId('A - B - C')).toBe('a_b_c');
  });

  it('removes leading and trailing underscores', () => {
    expect(generateFieldId('_Field_')).toBe('field');
    expect(generateFieldId('__Test__')).toBe('test');
  });
});

describe('generateUniqueId', () => {
  it('generates ID with default prefix', () => {
    const id = generateUniqueId();
    expect(id).toMatch(/^item_\d+_[a-z0-9]+$/);
  });

  it('generates ID with custom prefix', () => {
    const id = generateUniqueId('step');
    expect(id).toMatch(/^step_\d+_[a-z0-9]+$/);
  });

  it('generates unique IDs', () => {
    const id1 = generateUniqueId('field');
    const id2 = generateUniqueId('field');
    expect(id1).not.toBe(id2);
  });

  it('includes timestamp', () => {
    const before = Date.now();
    const id = generateUniqueId('test');
    const after = Date.now();
    
    const parts = id.split('_');
    const timestamp = parseInt(parts[1]);
    
    expect(timestamp).toBeGreaterThanOrEqual(before);
    expect(timestamp).toBeLessThanOrEqual(after);
  });

  it('includes random string', () => {
    const id = generateUniqueId('test');
    const parts = id.split('_');
    const randomPart = parts[2];
    
    expect(randomPart).toBeTruthy();
    expect(randomPart.length).toBeGreaterThan(0);
    expect(randomPart).toMatch(/^[a-z0-9]+$/);
  });
});

describe('uniqueFieldId', () => {
  it('keeps the id when it is free in this form', () => {
    expect(uniqueFieldId('first_name', [])).toBe('first_name');
  });

  it('appends the first free numeric suffix when the form already uses it', () => {
    expect(uniqueFieldId('first_name', ['first_name'])).toBe('first_name_2');
    expect(uniqueFieldId('first_name', ['first_name', 'first_name_2'])).toBe('first_name_3');
  });
});

describe('collectFieldIds', () => {
  it('lists every field id across all steps of one form', () => {
    const steps = [
      { id: 's1', title: 'A', fields: [{ id: 'first_name', type: 'text' as const, label: 'First name' }] },
      { id: 's2', title: 'B', fields: [{ id: 'notes', type: 'text' as const, label: 'Notes' }] },
    ];
    expect(collectFieldIds(steps)).toEqual(['first_name', 'notes']);
  });
});

describe('isCheckboxGroup', () => {
  it('is false for a non-checkbox field', () => {
    expect(isCheckboxGroup({ type: 'text' })).toBe(false);
  });

  it('is false for a single (boolean) checkbox with no options', () => {
    expect(isCheckboxGroup({ type: 'checkbox' })).toBe(false);
  });

  it('is true for a checkbox field with options', () => {
    expect(isCheckboxGroup({ type: 'checkbox', options: [{ value: 'a', label: 'A' }] })).toBe(true);
  });
});

describe('createNewField', () => {
  it('starts a new field with an auto id that is unique in the form', () => {
    const steps = [{ id: 's1', title: 'A', fields: [{ id: 'new_field', type: 'text' as const, label: 'New Field' }] }];
    expect(createNewField(steps)).toEqual({ id: 'new_field_2', idAuto: true, type: 'text', label: 'New Field', validation: {} });
  });
});
