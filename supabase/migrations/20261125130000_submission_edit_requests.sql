-- Issue #88: clients request an edit instead of editing a submission
-- directly. A client may open a request only while the submission is still
-- 'submitted' (QP has not started review); admin/developer read and
-- resolve every request through the normal (service-role) app server, but
-- RLS still has to hold if anyone reaches PostgREST with their own JWT.

CREATE TABLE public.submission_edit_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  submission_id uuid NOT NULL REFERENCES public.build_sheets(id) ON DELETE CASCADE,
  requested_by uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  message text NOT NULL CHECK (char_length(message) > 0),
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'declined')),
  resolved_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  resolution_note text,
  created_at timestamptz NOT NULL DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX idx_submission_edit_requests_submission_id ON public.submission_edit_requests(submission_id);
CREATE INDEX idx_submission_edit_requests_status ON public.submission_edit_requests(status);

ALTER TABLE public.submission_edit_requests ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.submission_edit_requests FROM anon;

-- A client may insert their own request, naming themselves as requested_by,
-- only while the parent submission is theirs and still 'submitted'.
CREATE POLICY "submission_edit_requests_insert_own"
  ON public.submission_edit_requests FOR INSERT
  TO authenticated
  WITH CHECK (
    requested_by = auth.uid()
    AND is_active_user(auth.uid())
    AND EXISTS (
      SELECT 1 FROM public.build_sheets
      WHERE id = submission_id AND user_id = auth.uid() AND status = 'submitted'
    )
  );

-- A client reads only their own requests, at any status, on any submission.
CREATE POLICY "submission_edit_requests_select_own"
  ON public.submission_edit_requests FOR SELECT
  TO authenticated
  USING (requested_by = auth.uid() AND is_active_user(auth.uid()));

-- No client UPDATE or DELETE policy at all: both are refused outright.

CREATE POLICY "submission_edit_requests_select_staff"
  ON public.submission_edit_requests FOR SELECT
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('admin', 'developer'));

CREATE POLICY "submission_edit_requests_update_staff"
  ON public.submission_edit_requests FOR UPDATE
  TO authenticated
  USING (public.get_user_role(auth.uid()) IN ('admin', 'developer'))
  WITH CHECK (public.get_user_role(auth.uid()) IN ('admin', 'developer'));
