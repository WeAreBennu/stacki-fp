-- Add the first cross-field rules (#26, #118) to the hosted build sheet modules.
--
-- The module seeds in frontend/src/lib/flows/modules/ now carry step rules, but
-- the seed script only creates missing modules, so modules that already exist
-- in a database get the rules here, as a new revision written through
-- update_form_schema_with_version (same as a builder save). Drafts keep the
-- revisions they are pinned to; new drafts pick up the new revision.
--
-- Each row sets "rules" on one step of one module. A module that does not
-- exist (a fresh database, seeded afterwards with the rules already in), was
-- deleted, lost the step, or already has exactly these rules is skipped, so
-- the migration is safe to run anywhere.
--
-- tests/unit/migrations/moduleRulesMigration.test.ts checks these rows equal
-- the rules in the seeds.

DO $migration$
DECLARE
  r RECORD;
  f form_schemas;
  new_schema JSONB;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
    ('standard-package', 'package', '[{"id":"pad_larger_than_die_length","field":"pad_length","operator":"gt","right":{"ref":"build.dieInfo.die.die_length"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"The die attach pad length must be larger than the die length."},{"id":"pad_larger_than_die_width","field":"pad_width","operator":"gt","right":{"ref":"build.dieInfo.die.die_width"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"The die attach pad width must be larger than the die width."},{"id":"die_thinner_than_package","field":"package_height","left":{"ref":"build.dieInfo.die.die_thickness"},"operator":"lt","right":{"ref":"package.package_height"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"warning","message":"The die are thicker than the package is high. Back grinding can thin them.","action":{"kind":"addService","service":"waferPrep","label":"Add back grinding"}}]'::jsonb),
    ('standard-sealing', 'sealing', '[{"id":"lid_die_thickness_client","field":"configurations.lid","left":{"ref":"build.dieInfo.die.die_thickness"},"operator":"lte","right":{"value":305,"unit":"um"},"when":[{"field":"row.method","operator":"eq","value":"lid"},{"field":"build.package.package.provider","operator":"eq","value":"qp"},{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"With a QP lid the die can be at most 12 mil (305 µm) thick.","action":{"kind":"addService","service":"waferPrep","label":"Add back grinding"}},{"id":"lid_die_thickness_wafer_prep","field":"configurations.lid","left":{"ref":"waferPrep.backgrind.final_thickness"},"operator":"lte","right":{"value":305,"unit":"um"},"when":[{"field":"row.method","operator":"eq","value":"lid"},{"field":"build.package.package.provider","operator":"eq","value":"qp"},{"field":"build.meta.dieFrom","operator":"eq","value":"wafer_prep"}],"severity":"review","message":"With a QP lid the die can be at most 12 mil (305 µm) thick.","action":{"kind":"goTo","section":"waferPrep","label":"Change the final thickness"}},{"id":"solder_seal_combo_lid","field":"configurations.lid","operator":"eq","right":{"value":"combo"},"when":[{"field":"row.seal","operator":"eq","value":"solder"}],"severity":"review","message":"A solder seal needs a combo lid."}]'::jsonb),
    ('overmold-package', 'package', '[{"id":"pad_larger_than_die_length","field":"pad_length","operator":"gt","right":{"ref":"build.dieInfo.die.die_length"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"The die attach pad length must be larger than the die length."},{"id":"pad_larger_than_die_width","field":"pad_width","operator":"gt","right":{"ref":"build.dieInfo.die.die_width"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"The die attach pad width must be larger than the die width."},{"id":"die_thinner_than_package","field":"package_height","left":{"ref":"build.dieInfo.die.die_thickness"},"operator":"lt","right":{"ref":"package.package_height"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"warning","message":"The die are thicker than the package is high. Back grinding can thin them.","action":{"kind":"addService","service":"waferPrep","label":"Add back grinding"}}]'::jsonb),
    ('bga-package', 'package', '[{"id":"pad_larger_than_die_length","field":"pad_length","operator":"gt","right":{"ref":"build.dieInfo.die.die_length"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"The die attach pad length must be larger than the die length."},{"id":"pad_larger_than_die_width","field":"pad_width","operator":"gt","right":{"ref":"build.dieInfo.die.die_width"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"The die attach pad width must be larger than the die width."},{"id":"die_thinner_than_package","field":"package_height","left":{"ref":"build.dieInfo.die.die_thickness"},"operator":"lt","right":{"ref":"package.package_height"},"when":[{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"warning","message":"The die are thicker than the package is high. Back grinding can thin them.","action":{"kind":"addService","service":"waferPrep","label":"Add back grinding"}}]'::jsonb)
    ) AS t(slug, step_id, rules)
  LOOP
    SELECT * INTO f FROM form_schemas
    WHERE slug = r.slug AND kind = 'module' AND deleted_at IS NULL;
    CONTINUE WHEN NOT FOUND;

    SELECT jsonb_set(
      f.schema,
      '{steps}',
      COALESCE(jsonb_agg(
        CASE WHEN step->>'id' = r.step_id THEN step || jsonb_build_object('rules', r.rules) ELSE step END
        ORDER BY ord
      ), '[]'::jsonb)
    )
    INTO new_schema
    FROM jsonb_array_elements(f.schema->'steps') WITH ORDINALITY AS e(step, ord);

    CONTINUE WHEN new_schema = f.schema;

    PERFORM update_form_schema_with_version(
      f.id, f.name, f.description, f.version, new_schema, f.created_by,
      'Add cross-field rules (#26)', f.document_number, f.document_revision
    );
  END LOOP;
END
$migration$;
