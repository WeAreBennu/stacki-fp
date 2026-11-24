-- Company fields in the build sheet header (#198).
--
-- The Contacts step of the shared-start module gets three optional fields:
-- company name, address and phone. A new draft prefills them from the
-- client's company (src/lib/flows/headerPrefill.ts); they are stored on the
-- draft and the submission as entered, so later company edits never change
-- old submissions.
--
-- The module seed carries the fields; a module that already exists in a
-- database gets them here, as a new revision written through
-- update_form_schema_with_version (same as a builder save). Drafts keep the
-- revisions they are pinned to. The fields go first in the step; any of them
-- already present (by id) is left alone, and nothing is written when all are
-- there, so the migration is safe to run anywhere (data only: no CI probe
-- change).
--
-- tests/unit/migrations/companyHeaderMigration.test.ts checks these fields
-- and the step description equal the seed (sharedStart.ts).

DO $migration$
DECLARE
  f form_schemas;
  header_fields CONSTANT JSONB := '[{"id":"company_name","type":"text","label":"Company","validation":{"required":false}},{"id":"company_address","type":"textarea","label":"Company address","validation":{"required":false}},{"id":"company_phone","type":"tel","label":"Company phone","validation":{"required":false}}]'::jsonb;
  step_description CONSTANT TEXT := 'Your company details are filled in from your company. Changes here apply to this build sheet only. Your own contact details come from your account.';
  new_schema JSONB;
BEGIN
  SELECT * INTO f FROM form_schemas
  WHERE slug = 'shared-start' AND kind = 'module' AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  SELECT jsonb_set(
    f.schema,
    '{steps}',
    COALESCE(jsonb_agg(
      CASE WHEN step->>'id' = 'contacts' THEN
        step || jsonb_build_object(
          'description', step_description,
          'fields', (
            SELECT COALESCE(jsonb_agg(h ORDER BY hord), '[]'::jsonb)
            FROM jsonb_array_elements(header_fields) WITH ORDINALITY AS hf(h, hord)
            WHERE NOT EXISTS (
              SELECT 1 FROM jsonb_array_elements(COALESCE(step->'fields', '[]'::jsonb)) AS ef(e)
              WHERE e->>'id' = h->>'id'
            )
          ) || COALESCE(step->'fields', '[]'::jsonb)
        )
      ELSE step END
      ORDER BY ord
    ), '[]'::jsonb)
  )
  INTO new_schema
  FROM jsonb_array_elements(f.schema->'steps') WITH ORDINALITY AS e(step, ord);

  IF new_schema = f.schema THEN
    RETURN;
  END IF;

  PERFORM update_form_schema_with_version(
    f.id, f.name, f.description, f.version, new_schema, f.created_by,
    'Add company header fields (#198)', f.document_number, f.document_revision
  );
END
$migration$;
