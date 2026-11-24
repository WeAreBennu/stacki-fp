-- The user's own name and email in the build sheet header (#222).
--
-- The Contacts step of the shared-start module gets optional "Your name" and
-- "Your email" fields, right after "Company phone" and before "Your phone". A
-- new draft prefills them from the user's account
-- (src/lib/flows/headerPrefill.ts); they are stored on the draft and the
-- submission as entered, so editing them on a build sheet never overwrites the
-- account and later account edits never change old submissions.
--
-- Same pattern as 20261119150000 and 20261121130000: the module seed carries
-- the fields; a module that already exists gets them here as a new revision
-- written through update_form_schema_with_version. Drafts keep the revisions
-- they are pinned to. Nothing is written when the fields and description are
-- already there, so the migration is safe to run again (data only: no CI probe
-- change).
--
-- tests/unit/migrations/ownNameEmailHeaderMigration.test.ts checks these fields
-- and the step description equal the seed (sharedStart.ts).

DO $migration$
DECLARE
  f form_schemas;
  own_identity_fields CONSTANT JSONB := '[{"id":"your_name","type":"text","label":"Your name","validation":{"required":false}},{"id":"your_email","type":"email","label":"Your email","validation":{"required":false}}]'::jsonb;
  step_description CONSTANT TEXT := 'Your company and contact details are filled in from your account. Changes here apply to this build sheet only.';
  new_schema JSONB;
BEGIN
  SELECT * INTO f FROM form_schemas
  WHERE slug = 'shared-start' AND kind = 'module' AND deleted_at IS NULL;
  IF NOT FOUND THEN
    RETURN;
  END IF;

  -- In the Contacts step: update the description and put any missing own
  -- identity fields after company_phone (first when that field is missing).
  SELECT jsonb_set(
    f.schema,
    '{steps}',
    COALESCE(jsonb_agg(
      CASE WHEN step->>'id' = 'contacts' THEN
        step || jsonb_build_object(
          'description', step_description,
          'fields', (
            SELECT jsonb_agg(placed.field ORDER BY placed.at)
            FROM (
              SELECT e.field, e.ord::numeric AS at
              FROM jsonb_array_elements(COALESCE(step->'fields', '[]'::jsonb)) WITH ORDINALITY AS e(field, ord)
              UNION ALL
              SELECT n.field, COALESCE((
                SELECT a.ord FROM jsonb_array_elements(COALESCE(step->'fields', '[]'::jsonb)) WITH ORDINALITY AS a(field, ord)
                WHERE a.field->>'id' = 'company_phone'
              ), 0) + (n.ord::numeric * 0.1)
              FROM jsonb_array_elements(own_identity_fields) WITH ORDINALITY AS n(field, ord)
              WHERE NOT EXISTS (
                SELECT 1 FROM jsonb_array_elements(COALESCE(step->'fields', '[]'::jsonb)) AS ef(e)
                WHERE e->>'id' = n.field->>'id'
              )
            ) AS placed
          )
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
    'Add your name and email to the header (#222)', f.document_number, f.document_revision
  );
END
$migration$;
