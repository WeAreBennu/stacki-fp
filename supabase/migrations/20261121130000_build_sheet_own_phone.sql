-- The user's own phone in the build sheet header (#125).
--
-- The Contacts step of the shared-start module gets an optional "Your phone"
-- field, right after "Company phone". A new draft prefills it from the
-- user's account (src/lib/flows/headerPrefill.ts); it is stored on the draft
-- and the submission as entered, so later account edits never change old
-- submissions. The secondary contact already has its fields (name, email,
-- phone) in the same step.
--
-- Same pattern as 20261119150000: the module seed carries the field; a
-- module that already exists gets it here as a new revision written through
-- update_form_schema_with_version. Drafts keep the revisions they are pinned
-- to. Nothing is written when the field is already there, so the migration
-- is safe to run again (data only: no CI probe change).
--
-- tests/unit/migrations/ownPhoneHeaderMigration.test.ts checks the field
-- equals the seed (sharedStart.ts).

DO $migration$
DECLARE
  f form_schemas;
  own_phone CONSTANT JSONB := '{"id":"your_phone","type":"tel","label":"Your phone","validation":{"required":false}}'::jsonb;
  new_schema JSONB;
BEGIN
  SELECT * INTO f FROM form_schemas
  WHERE slug = 'shared-start' AND kind = 'module' AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- In the Contacts step, without the field yet: put it after company_phone
  -- (first when that field is missing).
  SELECT jsonb_set(
    f.schema,
    '{steps}',
    COALESCE(jsonb_agg(
      CASE
        WHEN step->>'id' = 'contacts'
             AND NOT jsonb_path_exists(COALESCE(step->'fields', '[]'::jsonb), '$[*] ? (@.id == "your_phone")') THEN
          -- Each field keeps its position; the new one goes at company_phone's + 0.5.
          step || jsonb_build_object('fields', (
            SELECT jsonb_agg(placed.field ORDER BY placed.at)
            FROM (
              SELECT e.field, e.ord::numeric AS at
              FROM jsonb_array_elements(COALESCE(step->'fields', '[]'::jsonb)) WITH ORDINALITY AS e(field, ord)
              UNION ALL
              SELECT own_phone, COALESCE((
                SELECT a.ord FROM jsonb_array_elements(COALESCE(step->'fields', '[]'::jsonb)) WITH ORDINALITY AS a(field, ord)
                WHERE a.field->>'id' = 'company_phone'
              ), 0) + 0.5
            ) AS placed
          ))
        ELSE step
      END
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
    'Add your phone to the header (#125)', f.document_number, f.document_revision
  );
END
$migration$;
