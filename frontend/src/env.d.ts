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
      } | null;
      // True only when `user` is null because the profile exists but is
      // deactivated, not for a missing profile or an auth outage.
      accountInactive: boolean;
    }
  }
}
