// Throwaway accounts for specs that need their own user (so they never touch
// the seeded QA accounts or GoTrue's per-address email limit), plus teardown.

import { authAdmin, companyBySlug, rest } from './db';
import { RUN_ID } from './env';

// Seeded companies (scripts/seed-qa-users.ts): staff in QP, clients in Umbrella.
const companySlugFor = (role: ProvisionInput['role']) => (role === 'client' ? 'umbrella-photonics' : 'qp-technologies');

export interface ProvisionInput {
  email: string;
  role: 'client' | 'admin' | 'developer';
  password?: string;
  // Clients only: fill the account page fields so they land on /forms.
  complete?: boolean;
}

export const runEmail = (label: string) => `${RUN_ID}-${label}@example.com`.toLowerCase();

export async function provisionUser({ email, role, password, complete = true }: ProvisionInput): Promise<string> {
  const user = await authAdmin<{ id: string }>('users', {
    method: 'POST',
    body: JSON.stringify({ email, email_confirm: true, ...(password ? { password } : {}) }),
  });
  await rest('profiles', {
    method: 'POST',
    body: JSON.stringify({
      id: user.id,
      email,
      role,
      is_active: true,
      company_id: (await companyBySlug(companySlugFor(role))).id,
      ...(complete ? { first_name: 'Test', last_name: 'User' } : {}),
    }),
  });
  return user.id;
}

// Deletes the profile and the auth user for each address, if they exist.
export async function removeUsers(emails: string[]): Promise<void> {
  const { users } = await authAdmin<{ users: { id: string; email: string }[] }>('users?page=1&per_page=1000');
  for (const email of emails) {
    const match = users.find(u => u.email?.toLowerCase() === email.toLowerCase());
    await rest(`profiles?email=eq.${encodeURIComponent(email)}`, { method: 'DELETE' });
    if (match) await authAdmin(`users/${match.id}`, { method: 'DELETE' }).catch(() => {});
  }
}
