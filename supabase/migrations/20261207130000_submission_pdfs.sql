-- PDF generated on submit and stored (Phase II SOW, ADR 0001 row 4b, D4).
--
-- On a successful submit the app renders two PDFs per submission, the
-- customer copy and the internal (QP only) copy, and keeps them in the new
-- private bucket submission-pdfs under <build_sheet_id>/<copy>.pdf. The
-- download routes stream the stored file while it is current and render
-- on request otherwise (older submissions, storage failure, staff edits).
--
-- Only the app server touches either, with the service role, which
-- bypasses RLS. There is deliberately no storage or table policy for any
-- client JWT: a client can never list or read a stored PDF directly, so the
-- internal copy is unreachable outside the staff route, and the customer
-- copy is only served through the signed-in, owner-scoped route.

-- No explicit "public" column, same reason as 20260923000000: on a fresh
-- volume this runs before storage-api adds it (default false = private).
insert into storage.buckets (id, name)
values ('submission-pdfs', 'submission-pdfs')
on conflict (id) do nothing;

-- Where each copy is stored and what it was rendered from. A separate table
-- rather than columns on build_sheets: writing a path to build_sheets would
-- fire its updated_at, search_text and audit triggers, and updated_at is
-- part of the revision a stored copy is checked against, so recording a
-- copy would immediately make it stale. It also keeps storage paths out of
-- the column grant a client has on its own build_sheets rows.
CREATE TABLE IF NOT EXISTS public.submission_pdfs (
  build_sheet_id uuid NOT NULL REFERENCES public.build_sheets(id) ON DELETE CASCADE,
  copy text NOT NULL CHECK (copy IN ('customer', 'internal')),
  storage_path text NOT NULL CHECK (char_length(storage_path) > 0),
  -- The revision rendered from: build_sheets.version and updated_at, and
  -- for the internal copy build_sheet_internal_data.version (0 = none yet).
  sheet_version integer NOT NULL,
  sheet_updated_at timestamptz NOT NULL,
  internal_version integer,
  generated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (build_sheet_id, copy),
  CONSTRAINT submission_pdfs_internal_version_matches_copy CHECK (
    (copy = 'customer' AND internal_version IS NULL)
    OR (copy = 'internal' AND internal_version IS NOT NULL)
  )
);

COMMENT ON TABLE public.submission_pdfs IS
  'Stored submission PDFs (bucket submission-pdfs) and the build sheet revision each was rendered from. Server (service role) only.';

ALTER TABLE public.submission_pdfs ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON public.submission_pdfs FROM anon, authenticated;
