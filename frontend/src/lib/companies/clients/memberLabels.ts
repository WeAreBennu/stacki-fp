// How a company's user reads on its page (#199).

import { isoDate } from '@/lib/format/isoDate';
import type { CompanyMember } from './types';

type Named = Pick<CompanyMember, 'email' | 'first_name' | 'last_name'>;

// "First Last", or the email when they have no name yet.
export const memberName = ({ first_name, last_name, email }: Named) =>
  [first_name, last_name].filter(Boolean).join(' ') || email;

export const lastSignIn = (value: string | null) => (value ? isoDate(value) : 'Never');

export const memberStatus = (member: Pick<CompanyMember, 'is_active'>) => (member.is_active ? 'Active' : 'Deactivated');
