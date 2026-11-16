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
        // True after an admin set or reset their password, until they choose
        // their own on the account page (/auth/signup).
        mustChangePassword: boolean;
      } | null;
      // True only when `user` is null because the profile exists but is
      // deactivated, not for a missing profile or an auth outage.
      accountInactive: boolean;
      // True only when `user` is null because a client signed in with a
      // password (clients may only use the email link).
      passwordBlocked: boolean;
    }
  }
}
