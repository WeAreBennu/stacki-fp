// An in-memory EditUserDeps double for the company clients rules (#199).
import { vi } from 'vitest';
import type { EditUserDeps } from '@/lib/users/editUser';
import type { User } from '@/lib/users/types';

export const CLIENT: User = {
  id: 'u1',
  email: 'ada@example.com',
  role: 'client',
  company_id: 'c1',
  first_name: 'Ada',
  last_name: null,
  job_title: null,
  is_active: true,
  must_change_password: false,
  created_at: 't0',
  updated_at: 't0',
};

export function membershipDeps(user: User | null = CLIENT, overrides: Partial<EditUserDeps> = {}): EditUserDeps {
  return {
    getProfile: vi.fn(async () => user),
    emailTaken: vi.fn(async () => false),
    setAuthEmail: vi.fn(async () => 'ok' as const),
    companyAssignable: vi.fn(async () => true),
    updateProfile: vi.fn(async (_id, changes) => ({ ok: true as const, user: { ...(user as User), ...changes } })),
    audit: vi.fn(async () => {}),
    mainContactCompany: vi.fn(async () => null),
    auditMainContactCleared: vi.fn(async () => {}),
    ...overrides,
  };
}
