/// <reference path="../.astro/types.d.ts" />
/// <reference types="astro/client" />

import type { UserRole } from '@/lib/users/types';

declare global {
  namespace App {
    interface Locals {
      user: {
        id: string;
        email: string;
        role: UserRole;
        // False for a client who has not filled in the account page yet.
        profileComplete: boolean;
        // Admin-verified US person: may view ITAR controlled submissions.
        usPerson: boolean;
      } | null;
    }
  }
}
