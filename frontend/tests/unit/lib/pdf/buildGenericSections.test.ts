import { describe, it, expect } from 'vitest';
import { buildGenericSections } from '@/lib/pdf/buildGenericSections';

describe('buildGenericSections', () => {
  it('turns each nested step into its own section with humanized field labels', () => {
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

  it('passes a repeatable group (array of row objects) through unchanged for the renderer to format', () => {
    const rows = [{ width: '1mm', qty: 2 }, { width: '2mm', qty: 1 }];
    const sections = buildGenericSections({ dies: { items: rows } });

    expect(sections).toEqual([{ title: 'Dies', fields: [{ label: 'Items', value: rows }] }]);
  });

  it('collects flat (non-nested) top-level fields into one shared "Submission details" section', () => {
    const sections = buildGenericSections({ company_name: 'Acme', priority: 'high', notes: '' });

    expect(sections).toEqual([
      {
        title: 'Submission details',
        fields: [
          { label: 'Company name', value: 'Acme' },
          { label: 'Priority', value: 'high' },
        ],
      },
    ]);
  });

  it('puts the flat-fields section first, ahead of any nested step sections', () => {
    const sections = buildGenericSections({
      company_name: 'Acme',
      shipping: { ship_method: 'Ground' },
    });

    expect(sections.map((s) => s.title)).toEqual(['Submission details', 'Shipping']);
  });

  it('omits the "Submission details" section entirely when there are no flat fields', () => {
    const sections = buildGenericSections({ shipping: { ship_method: 'Ground' } });
    expect(sections.some((s) => s.title === 'Submission details')).toBe(false);
  });
});
