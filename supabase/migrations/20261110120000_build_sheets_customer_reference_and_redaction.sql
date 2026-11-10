-- Issue #13: customer submission history page.
--
-- 1. Every build_sheets row needs a stable, unique, human-readable reference
--    so the customer page never puts the row id in a URL (AGENTS.md). Rows
--    with a document_number already have a readable identity; older rows do
--    not, so a generated fallback (BS-<8 base36 chars>) is backfilled and a
--    trigger fills it for new rows that have no document_number yet.
-- 2. Overlaps #88: build_sheets_select_own currently returns every column to
--    the row owner, including review_notes and reviewed_by (admin-internal).
--    submission_versions_select_own exposes version/edit history the same
--    way. A customer-safe view gives the client (anon key + their own JWT) a
--    column-restricted read of their own rows, and client read access to
--    submission_versions is dropped outright - the app never needs it and
--    the customer page never shows version history.

ALTER TABLE build_sheets ADD COLUMN reference TEXT;

CREATE OR REPLACE FUNCTION generate_build_sheet_reference()
RETURNS TEXT AS $$
DECLARE
  candidate TEXT;
BEGIN
  LOOP
    candidate := 'BS-' || upper(substr(md5(gen_random_uuid()::text), 1, 8));
    EXIT WHEN NOT EXISTS (SELECT 1 FROM build_sheets WHERE reference = candidate);
  END LOOP;
  RETURN candidate;
END;
$$ LANGUAGE plpgsql;

-- Backfill: prefer the existing document number/revision when present (it is
-- already unique per submission and human-readable); otherwise generate one.
UPDATE build_sheets
SET reference = CASE
  WHEN document_number IS NOT NULL AND document_revision IS NOT NULL
    THEN document_number || '-' || document_revision
  WHEN document_number IS NOT NULL
    THEN document_number
  ELSE generate_build_sheet_reference()
END
WHERE reference IS NULL;

-- document_number is not guaranteed unique across submissions on its own
-- (a schema can be resubmitted), so dedupe any backfilled collisions before
-- the unique constraint below.
DO $$
DECLARE
  dup RECORD;
BEGIN
  FOR dup IN
    SELECT id FROM (
      SELECT id, row_number() OVER (PARTITION BY reference ORDER BY created_at) AS rn
      FROM build_sheets
    ) ranked
    WHERE rn > 1
  LOOP
    UPDATE build_sheets SET reference = generate_build_sheet_reference() WHERE id = dup.id;
  END LOOP;
END $$;

ALTER TABLE build_sheets ALTER COLUMN reference SET NOT NULL;
ALTER TABLE build_sheets ADD CONSTRAINT build_sheets_reference_unique UNIQUE (reference);

CREATE OR REPLACE FUNCTION build_sheets_set_reference()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.reference IS NULL THEN
    IF NEW.document_number IS NOT NULL AND NEW.document_revision IS NOT NULL THEN
      NEW.reference := NEW.document_number || '-' || NEW.document_revision;
    ELSIF NEW.document_number IS NOT NULL THEN
      NEW.reference := NEW.document_number;
    ELSE
      NEW.reference := generate_build_sheet_reference();
    END IF;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER build_sheets_reference
  BEFORE INSERT ON build_sheets
  FOR EACH ROW EXECUTE FUNCTION build_sheets_set_reference();

-- Column-restricted read for the row owner: no review_notes, reviewed_by or
-- search_text. security_invoker means the view runs with the querying
-- client's own privileges, so build_sheets_select_own (user_id = auth.uid())
-- still decides which rows are visible - this only narrows the columns.
CREATE VIEW build_sheets_customer_view
WITH (security_invoker = true) AS
SELECT
  id,
  user_id,
  form_id,
  form_schema_id,
  status,
  form_data,
  reference,
  document_number,
  document_revision,
  version,
  module_revisions,
  flow_version,
  created_at,
  updated_at
FROM build_sheets;

GRANT SELECT ON build_sheets_customer_view TO authenticated;

DROP POLICY IF EXISTS "submission_versions_select_own" ON submission_versions;
