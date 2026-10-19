-- Safe submission search (#96)
--
-- The admin search used a PostgREST or() filter built from raw input, which
-- both failed ("form_data::text" is not allowed there) and let a caller alter
-- the filter. Search now runs as one bound ilike on search_text, a plain text
-- copy of the form data and review notes that a trigger keeps current.
-- Confidential (ITAR) values are already ciphertext in form_data, so the copy
-- holds nothing readable for them.

ALTER TABLE build_sheets ADD COLUMN search_text TEXT;

CREATE OR REPLACE FUNCTION build_sheets_set_search_text()
RETURNS TRIGGER
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.search_text := coalesce(NEW.form_data::text, '') || ' ' || coalesce(NEW.review_notes, '');
  RETURN NEW;
END;
$$;

CREATE TRIGGER build_sheets_search_text
  BEFORE INSERT OR UPDATE OF form_data, review_notes ON build_sheets
  FOR EACH ROW EXECUTE FUNCTION build_sheets_set_search_text();

-- Backfill existing rows (fires the trigger).
UPDATE build_sheets SET form_data = form_data;
