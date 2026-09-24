// The 10 seeded QA accounts (see scripts/seed-qa-users.ts).
// *1 = primary, *2 = concurrency partner, dev3 = role-change target,
// admin3 / client3 = deactivation targets, client4 = account-completion
// target (seeded with no name, so it always starts on /auth/signup).

export type Role = 'developer' | 'admin' | 'client';

export interface Account {
  email: string;
  password: string;
  role: Role;
}

const dev = (n: number): Account => ({ email: `dev${n}@qp.local`, password: 'DevPassword123!', role: 'developer' });
const admin = (n: number): Account => ({ email: `admin${n}@qp.local`, password: 'AdminPassword123!', role: 'admin' });
const client = (email: string): Account => ({ email, password: 'ClientPassword123!', role: 'client' });

export const ACCOUNTS = {
  dev1: dev(1),
  dev2: dev(2),
  dev3: dev(3),
  admin1: admin(1),
  admin2: admin(2),
  admin3: admin(3),
  client1: client('client1@acme.example.com'),
  client2: client('client2@globex.example.com'),
  client3: client('client3@initech.example.com'),
  client4: client('client4@umbrella.example.com'),
} as const;

export type AccountKey = keyof typeof ACCOUNTS;

export const ACCOUNT_KEYS = Object.keys(ACCOUNTS) as AccountKey[];
