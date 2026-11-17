-- Only admins manage user accounts. Developers keep the form builder and
-- module access, and may still read every profile (the builder's Assign
-- Access lists clients), but no longer create, change or delete profiles
-- through the API. The app enforces the same in its routes (requireRole
-- ['admin'] on POST/PATCH/DELETE /api/users*).
--
-- Replaces the 20260915151262 policies that allowed ('admin', 'developer').
-- profiles_update_own (a user editing their own row) is unchanged.

DROP POLICY IF EXISTS "profiles_insert_admin" ON public.profiles;
CREATE POLICY "profiles_insert_admin"
  ON public.profiles FOR INSERT
  TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

DROP POLICY IF EXISTS "profiles_update_admin" ON public.profiles;
CREATE POLICY "profiles_update_admin"
  ON public.profiles FOR UPDATE
  TO authenticated
  USING (public.get_user_role(auth.uid()) = 'admin')
  WITH CHECK (public.get_user_role(auth.uid()) = 'admin');

DROP POLICY IF EXISTS "profiles_delete_admin" ON public.profiles;
CREATE POLICY "profiles_delete_admin"
  ON public.profiles FOR DELETE
  TO authenticated
  USING (public.get_user_role(auth.uid()) = 'admin');
