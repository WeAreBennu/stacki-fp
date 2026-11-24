import { describe, expect, it } from 'vitest';
import { formatAddress, mainAddress } from '@/lib/companies/address';
import { ACME } from './fakeStore';

const full = {
  ...ACME,
  billing_line1: '1 Main St', billing_line2: 'Suite 2', billing_city: 'Austin', billing_region: 'TX',
  billing_postal_code: '78701', billing_country: 'USA',
};

describe('formatAddress', () => {
  it('writes one address as lines, city, region and postal code on one line', () => {
    expect(formatAddress(full, 'billing')).toBe('1 Main St\nSuite 2\nAustin, TX 78701\nUSA');
  });

  it('leaves out the parts that are empty', () => {
    expect(formatAddress(ACME, 'billing')).toBe('Austin');
    expect(formatAddress({ ...ACME, billing_city: null, billing_postal_code: '78701' }, 'billing')).toBe('78701');
  });

  it('answers null for an empty address', () => {
    expect(formatAddress(ACME, 'shipping')).toBeNull();
  });
});

describe('mainAddress', () => {
  it('is the billing address, or the shipping one when billing is empty', () => {
    expect(mainAddress(full)).toBe('1 Main St\nSuite 2\nAustin, TX 78701\nUSA');
    expect(mainAddress({ ...ACME, billing_city: null, shipping_line1: 'Dock 4' })).toBe('Dock 4');
    expect(mainAddress({ ...ACME, billing_city: null })).toBeNull();
  });
});
