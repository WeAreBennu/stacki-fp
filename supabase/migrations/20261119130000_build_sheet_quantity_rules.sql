-- Quantity checks (#200) on the hosted build sheet modules.
--
-- Seal quantities must add up to the build's package quantity (review: the
-- client may submit, QP is asked to look), and shipping split quantities
-- must add up to all builds together (warning). The module seeds carry these
-- rules; modules that already exist in a database get them here, as a new
-- revision written through update_form_schema_with_version (same as a
-- builder save). Drafts keep the revisions they are pinned to.
--
-- Each row sets the full "rules" of one step. A module or step that does not
-- exist, or already has exactly these rules, is skipped, so the migration is
-- safe to run anywhere (data only: no schema change, no CI probe change).
--
-- tests/unit/migrations/moduleRulesMigration.test.ts checks these rows,
-- together with 20261118130000, equal the rules in the seeds.

DO $migration$
DECLARE
  r RECORD;
  f form_schemas;
  new_schema JSONB;
BEGIN
  FOR r IN
    SELECT * FROM (VALUES
    ('standard-sealing', 'sealing', '[{"id":"lid_die_thickness_client","field":"configurations.lid","left":{"ref":"build.dieInfo.die.die_thickness"},"operator":"lte","right":{"value":305,"unit":"um"},"when":[{"field":"row.method","operator":"eq","value":"lid"},{"field":"build.package.package.provider","operator":"eq","value":"qp"},{"field":"build.meta.dieFrom","operator":"eq","value":"client"}],"severity":"review","message":"With a QP lid the die can be at most 12 mil (305 µm) thick.","action":{"kind":"addService","service":"waferPrep","label":"Add back grinding"}},{"id":"lid_die_thickness_wafer_prep","field":"configurations.lid","left":{"ref":"waferPrep.backgrind.final_thickness"},"operator":"lte","right":{"value":305,"unit":"um"},"when":[{"field":"row.method","operator":"eq","value":"lid"},{"field":"build.package.package.provider","operator":"eq","value":"qp"},{"field":"build.meta.dieFrom","operator":"eq","value":"wafer_prep"}],"severity":"review","message":"With a QP lid the die can be at most 12 mil (305 µm) thick.","action":{"kind":"goTo","section":"waferPrep","label":"Change the final thickness"}},{"id":"solder_seal_combo_lid","field":"configurations.lid","operator":"eq","right":{"value":"combo"},"when":[{"field":"row.seal","operator":"eq","value":"solder"}],"severity":"review","message":"A solder seal needs a combo lid."},{"id":"seal_quantity_total","field":"configurations","left":{"ref":"sealing.configurations","aggregate":"sum","child":"config_quantity"},"operator":"eq","right":{"ref":"build.package.package.package_quantity"},"severity":"review","message":"The sealing quantities should add up to the build quantity on the package page."}]'::jsonb),
    ('bga-sealing', 'sealing', '[{"id":"seal_quantity_total","field":"seals","left":{"ref":"sealing.seals","aggregate":"sum","child":"seal_quantity"},"operator":"eq","right":{"ref":"build.package.package.package_quantity"},"severity":"review","message":"The sealing quantities should add up to the build quantity on the package page."}]'::jsonb),
    ('shared-ending', 'shipping', '[{"id":"ship_split_total","field":"ship_splits","left":{"ref":"shipping.ship_splits","aggregate":"sum","child":"split_quantity"},"operator":"eq","right":{"ref":"builds.package.package.package_quantity","aggregate":"total"},"severity":"warning","message":"The quantities for each address should add up to the quantity of all builds together."}]'::jsonb)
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
      'Add quantity checks (#200)', f.document_number, f.document_revision
    );
  END LOOP;
END
$migration$;
