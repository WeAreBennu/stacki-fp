import { describe, it, expect } from 'vitest';
import { buildGenericSections } from '@/lib/pdf/buildGenericSections';

describe('buildGenericSections', () => {
  it('turns each step into its own section with humanized field labels', () => {
    const sections = buildGenericSections({
      contact_info: { company_name: 'Acme', purchase_order_number: 'PO-42' },
      shipping: { ship_method: 'Ground' },
    });

    expect(sections).toEqual([
      {
        title: 'Contact info',
        fields: [
          { label: 'Company name', value: 'Acme' },
          { label: 'Purchase order number', value: 'PO-42' },
        ],
      },
      { title: 'Shipping', fields: [{ label: 'Ship method', value: 'Ground' }] },
    ]);
  });

  it('omits empty values and group-row toggle fields', () => {
    const sections = buildGenericSections({
      contact_info: { company_name: '', notes: null, phone: '+1-555-0100', dies__toggles: { r1: true } },
    });

    expect(sections).toEqual([{ title: 'Contact info', fields: [{ label: 'Phone', value: '+1-555-0100' }] }]);
  });

  it('drops a step with no filled fields entirely', () => {
    expect(buildGenericSections({ empty_step: { a: '', b: null } })).toEqual([]);
  });

  it('describes a repeatable group (array of row objects) as readable text per row', () => {
    const sections = buildGenericSections({
      dies: { items: [{ width: '1mm', qty: 2 }, { width: '2mm', qty: 1 }] },
    });

    expect(sections).toEqual([
      {
        title: 'Dies',
        fields: [{ label: 'Items', value: 'Width: 1mm, Qty: 2; Width: 2mm, Qty: 1' }],
      },
    ]);
  });

  it('keeps a non-object step value as its own single-field section', () => {
    const sections = buildGenericSections({ notes: 'Rush order' });

    expect(sections).toEqual([{ title: 'Notes', fields: [{ label: 'Notes', value: 'Rush order' }] }]);
  });

  it('drops a non-object step value that is empty', () => {
    expect(buildGenericSections({ notes: null, other: '' })).toEqual([]);
  });
});
