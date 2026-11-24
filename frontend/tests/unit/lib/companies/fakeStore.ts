// An in-memory CompanyStore double for the company rules' tests.
import { vi } from 'vitest';
import type { CompanyStore } from '@/lib/companies/store';
import type { Company } from '@/lib/companies/types';

export const ACME: Company = {
  id: 'c1', name: 'Acme Inc', slug: 'acme-inc', is_active: true, created_at: 't0', updated_at: 't0',
  billing_line1: null, billing_line2: null, billing_city: 'Austin', billing_region: null, billing_postal_code: null, billing_country: null,
  shipping_line1: null, shipping_line2: null, shipping_city: null, shipping_region: null, shipping_postal_code: null, shipping_country: null,
  main_phone: null, contact_email: null, notes: null, main_contact_id: null,
};

export function fakeStore(overrides: Partial<CompanyStore> = {}): CompanyStore {
  return {
    find: vi.fn(async (id: string) => (id === ACME.id ? ACME : null)),
    slugTaken: vi.fn(async () => false),
    insert: vi.fn(async (row) => ({ ok: true as const, company: { ...ACME, ...row, id: 'new' } })),
    update: vi.fn(async (_id, changes) => ({ ok: true as const, company: { ...ACME, ...changes } })),
    remove: vi.fn(async () => ({ ok: true as const })),
    usage: vi.fn(async () => ({ users: 0, submissions: 0 })),
    isMember: vi.fn(async () => true),
    audit: vi.fn(async () => undefined),
    ...overrides,
  };
}
