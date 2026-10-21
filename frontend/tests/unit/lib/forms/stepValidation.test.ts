import { describe, it, expect } from 'vitest';
import { validateStepFields } from '@/lib/forms/stepValidation';
import type { FormField } from '@/lib/forms/types';

describe('validateStepFields', () => {
  it('reports an error when a required field has no value', () => {
    const fields: FormField[] = [
      { id: 'name', type: 'text', label: 'Name', validation: { required: true } },
    ];

    const result = validateStepFields(fields, {});

    expect(result.valid).toBe(false);
    expect(result.errors.name).toBe('Name is required');
  });

  it('is valid when a required field has a value', () => {
    const fields: FormField[] = [
      { id: 'name', type: 'text', label: 'Name', validation: { required: true } },
    ];

    const result = validateStepFields(fields, { name: 'Ada' });

    expect(result.valid).toBe(true);
    expect(result.errors).toEqual({});
  });

  it('reports an error when a required multi-select checkbox field has no selections', () => {
    // An empty array is truthy in JS, so a naive `!value` check never
    // catches this - "at least one must be selected" needs an explicit
    // array-length check.
    const fields: FormField[] = [
      {
        id: 'service_type',
        type: 'checkbox',
        label: 'Services Required',
        options: [
          { label: 'Back Grinding', value: 'back_grinding' },
          { label: 'Dicing', value: 'dicing' },
        ],
        validation: { required: true },
      },
    ];

    const result = validateStepFields(fields, { service_type: [] });

    expect(result.valid).toBe(false);
    expect(result.errors.service_type).toBe('Services Required is required');
  });

  it('is valid when a required multi-select checkbox field has at least one selection', () => {
    const fields: FormField[] = [
      {
        id: 'service_type',
        type: 'checkbox',
        label: 'Services Required',
        options: [
          { label: 'Back Grinding', value: 'back_grinding' },
          { label: 'Dicing', value: 'dicing' },
        ],
        validation: { required: true },
      },
    ];

    const result = validateStepFields(fields, { service_type: ['dicing'] });

    expect(result.valid).toBe(true);
  });

  it('uses a custom requiredMessage when provided', () => {
    const fields: FormField[] = [
      {
        id: 'name',
        type: 'text',
        label: 'Name',
        validation: { required: true, requiredMessage: 'Please tell us your name' },
      },
    ];

    const result = validateStepFields(fields, {});

    expect(result.errors.name).toBe('Please tell us your name');
  });

  it('reports an error when a number is below the configured minimum', () => {
    const fields: FormField[] = [
      { id: 'age', type: 'number', label: 'Age', validation: { min: 18 } },
    ];

    const result = validateStepFields(fields, { age: 12 });

    expect(result.valid).toBe(false);
    expect(result.errors.age).toBe('Age must be at least 18');
  });

  it('reports an error when a number is above the configured maximum', () => {
    const fields: FormField[] = [
      { id: 'age', type: 'number', label: 'Age', validation: { max: 65 } },
    ];

    const result = validateStepFields(fields, { age: 90 });

    expect(result.errors.age).toBe('Age must be at most 65');
  });

  it('is valid when a number falls within min and max', () => {
    const fields: FormField[] = [
      { id: 'age', type: 'number', label: 'Age', validation: { min: 18, max: 65 } },
    ];

    const result = validateStepFields(fields, { age: 30 });

    expect(result.valid).toBe(true);
  });

  it('reports an error when a value does not match the configured pattern', () => {
    const fields: FormField[] = [
      { id: 'zip', type: 'text', label: 'Zip Code', validation: { pattern: '^\\d{5}$' } },
    ];

    const result = validateStepFields(fields, { zip: 'abcde' });

    expect(result.valid).toBe(false);
    expect(result.errors.zip).toBe('Zip Code format is invalid');
  });

  it('is valid when a value matches the configured pattern', () => {
    const fields: FormField[] = [
      { id: 'zip', type: 'text', label: 'Zip Code', validation: { pattern: '^\\d{5}$' } },
    ];

    const result = validateStepFields(fields, { zip: '94103' });

    expect(result.valid).toBe(true);
  });

  describe('unit fields', () => {
    const thicknessField: FormField = {
      id: 'thickness',
      type: 'unit',
      label: 'Thickness',
      units: [
        { label: 'Microns', value: 'um', conversionFactor: 1 },
        { label: 'Mils', value: 'mil', conversionFactor: 25.4 },
      ],
      validation: { min: 10, max: 100 },
    };

    it('reads min/max without a unit in the first-listed unit, converting from whatever unit is selected', () => {
      // 1 mil = 25.4 microns, so 5 mils = 127 microns, over the max of 100
      const result = validateStepFields([thicknessField], {
        thickness: { value: 5, unit: 'mil' },
      });

      expect(result.valid).toBe(false);
      expect(result.errors.thickness).toBe('Thickness must be at most 100 um (3.94 mil)');
    });

    it('is valid when the converted value falls within min/max', () => {
      const result = validateStepFields([thicknessField], {
        thickness: { value: 50, unit: 'um' },
      });

      expect(result.valid).toBe(true);
    });

    it('reports below-minimum using the canonical unit scale', () => {
      const result = validateStepFields([thicknessField], {
        thickness: { value: 1, unit: 'um' },
      });

      expect(result.errors.thickness).toBe('Thickness must be at least 10 um');
    });

    it('skips min/max validation when there is no value yet', () => {
      const result = validateStepFields([thicknessField], {
        thickness: { value: '', unit: 'um' },
      });

      expect(result.valid).toBe(true);
    });

    it('asks for a unit when the selected unit is not one of the field units', () => {
      const result = validateStepFields([thicknessField], {
        thickness: { value: 500, unit: 'inch' },
      });

      expect(result.errors.thickness).toBe('Select a unit of measurement');
    });

    it('asks for a unit when a number is entered without one', () => {
      const result = validateStepFields([thicknessField], {
        thickness: { value: 50, unit: '' },
      });

      expect(result.errors.thickness).toBe('Select a unit of measurement');
    });

    it('treats a unit value without a number as empty for required', () => {
      const required = { ...thicknessField, validation: { required: true } };

      const result = validateStepFields([required], { thickness: { value: '', unit: 'um' } });

      expect(result.errors.thickness).toBe('Thickness is required');
    });

    it('treats a unit missing conversionFactor as factor 1 on both sides', () => {
      const fieldWithGap: FormField = {
        id: 'thickness',
        type: 'unit',
        label: 'Thickness',
        units: [
          { label: 'Microns', value: 'um' },
          { label: 'Mils', value: 'mil' },
        ],
        validation: { min: 10, max: 100 },
      };

      const result = validateStepFields([fieldWithGap], {
        thickness: { value: 5, unit: 'mil' },
      });

      expect(result.valid).toBe(false);
      expect(result.errors.thickness).toBe('Thickness must be at least 10 um (10 mil)');
    });
  });
});
