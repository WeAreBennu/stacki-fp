-- Internal (QP only) answers of a build sheet (#121).
--
-- Fields and steps marked internal in a module are for QP alone, e.g. the QP
-- review block. Their values live here, apart from build_sheets.form_data,
-- so a client can never read them at any layer: build_sheets_select_own and
-- the customer view return form_data to its owner, and search_text is built
-- from form_data. Only admin and developer users may read or write this
-- table. The app writes through the server (service role), checks the
-- version for concurrent edits and records every save in audit_log.
--
-- data is keyed by section path, then step and field:
--   { "start": { "qp_review": { "signed_by": "..." } } }

CREATE TABLE IF NOT EXISTS public.build_sheet_internal_data (
  build_sheet_id uuid PRIMARY KEY REFERENCES public.build_sheets(id) ON DELETE CASCADE,
  data jsonb NOT NULL DEFAULT '{}'::jsonb,
  version integer NOT NULL DEFAULT 1 CHECK (version >= 1),
  updated_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT build_sheet_internal_data_is_object CHECK (jsonb_typeof(data) = 'object')
);

ALTER TABLE public.build_sheet_internal_data ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.build_sheet_internal_data FROM anon;

DROP POLICY IF EXISTS "build_sheet_internal_data_select_staff" ON public.build_sheet_internal_data;
CREATE POLICY "build_sheet_internal_data_select_staff"
  ON public.build_sheet_internal_data FOR SELECT
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP POLICY IF EXISTS "build_sheet_internal_data_insert_staff" ON public.build_sheet_internal_data;
CREATE POLICY "build_sheet_internal_data_insert_staff"
  ON public.build_sheet_internal_data FOR INSERT
  TO authenticated
  WITH CHECK (public.get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP POLICY IF EXISTS "build_sheet_internal_data_update_staff" ON public.build_sheet_internal_data;
CREATE POLICY "build_sheet_internal_data_update_staff"
  ON public.build_sheet_internal_data FOR UPDATE
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('admin', 'developer'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('admin', 'developer'));

DROP TRIGGER IF EXISTS build_sheet_internal_data_updated_at ON public.build_sheet_internal_data;
CREATE TRIGGER build_sheet_internal_data_updated_at
  BEFORE UPDATE ON public.build_sheet_internal_data
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
