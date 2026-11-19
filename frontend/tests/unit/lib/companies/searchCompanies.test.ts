import { describe, expect, it } from 'vitest';
import { searchCompanies } from '@/lib/companies/searchCompanies';
import { ACME } from './fakeStore';

const GLOBEX = { ...ACME, id: 'c2', name: 'Globex Devices', billing_city: null, contact_email: 'buyer@globex.example' };

describe('searchCompanies', () => {
  it('keeps every company for a blank query', () => {
    expect(searchCompanies([ACME, GLOBEX], '  ')).toEqual([ACME, GLOBEX]);
  });

  it('matches the name, contact email or a city, ignoring case', () => {
    expect(searchCompanies([ACME, GLOBEX], ' globex ')).toEqual([GLOBEX]);
    expect(searchCompanies([ACME, GLOBEX], 'AUSTIN')).toEqual([ACME]);
    expect(searchCompanies([ACME, GLOBEX], 'buyer@')).toEqual([GLOBEX]);
    expect(searchCompanies([ACME, GLOBEX], 'initech')).toEqual([]);
  });
});
