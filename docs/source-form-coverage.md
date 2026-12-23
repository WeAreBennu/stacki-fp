# Build sheet coverage of the source forms

Generated from `frontend/src/lib/flows/sourceForms/` and the module seeds in `frontend/src/lib/flows/modules/`.
Do not edit by hand: run `bun scripts/source-form-coverage.ts` in `frontend/`.
`tests/unit/lib/flows/sourceForms/coverageDoc.test.ts` fails when this file is out of date.

Each module step is mapped to the paper forms its questions come from. **Evidenced** means a replayed QP sample sheet
(`frontend/tests/unit/lib/flows/qpSheets/`) or a QP document shows it; **inferred** means only the flow design
(FigJam board, build type layouts) suggests it. Field counts are the fields the module seed defines for that step.

## Summary

| Form | Title | Module steps | Fields | Inferred steps |
|---|---|---|---|---|
| FM015 | Back grinding / wafer prep and dicing build sheet | 13 | 84 | 6 |
| FM013 | Standard assembly build sheet | 17 | 102 | 9 |
| FM046 | Overmold assembly build sheet | 15 | 97 | 10 |
| FM183 | BGA, flip chip and COB assembly build sheet | 18 | 112 | 11 |

## FM015: Back grinding / wafer prep and dicing build sheet

13 module steps, 84 fields, 6 steps inferred.

| Module | Step | Fields | Field ids | Basis | Evidence |
|---|---|---|---|---|---|
| Start (`shared-start`) | Contacts (`contacts`) | 9 | `company_name`, `company_address`, `company_phone`, `company_email`, `your_name`, `your_email`, `your_phone`, `add_secondary`, `secondary_contacts` | Evidenced | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Order (`order`) | 6 | `payment_method`, `po_number`, `medical`, `dpas`, `dpas_rating`, `itar` | Inferred | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Delivery (`delivery`) | 2 | `delivery_speed`, `partial_shipments` | Inferred | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Measurements (`measurements`) | 1 | `default_unit` | Inferred | added for the portal to save picking a unit on every field; not on a source form |
| Wafer prep (`wafer-prep`) | Wafer (`wafer`) | 6 | `project_name`, `wafer_material`, `diameter`, `quantity_type`, `wafer_quantity`, `processing` | Evidenced | sheet3and4WaferPrepQfn.test.ts (sample sheet 4, backgrind / dicing) |
| Wafer prep (`wafer-prep`) | Wafer IDs (`ids`) | 2 | `ids_known`, `wafers` | Evidenced | sheet3and4WaferPrepQfn.test.ts (sample sheet 4, backgrind / dicing) |
| Wafer prep (`wafer-prep`) | Wafer features (`features`) | 11 | `test_patterns`, `ink_dots`, `bumped`, `bump_material`, `bump_height`, `multi_project`, `mpw_files`, `passivated`, `probed`, `die_features`, `air_bridge_drawing` | Evidenced | sheet3and4WaferPrepQfn.test.ts (sample sheet 4, backgrind / dicing) |
| Wafer prep (`wafer-prep`) | Backgrind (`backgrind`) | 6 | `backgrind`, `initial_thickness`, `final_thickness`, `backside_material`, `backside_description`, `qp_processing` | Evidenced | sheet3and4WaferPrepQfn.test.ts (sample sheet 4, backgrind / dicing) |
| Wafer prep (`wafer-prep`) | Dicing (`dicing`) | 9 | `dicing`, `dicing_material`, `x_index`, `y_index`, `street_width`, `die_size_x`, `die_size_y`, `sacrifice_die`, `ring_and_shipper` | Evidenced | sheet3and4WaferPrepQfn.test.ts (sample sheet 4, backgrind / dicing) |
| Wafer prep (`wafer-prep`) | Pick and place (`picking`) | 11 | `pick_place`, `pick_count_waffle_gel`, `pick_count_assembly`, `die_carrier`, `carrier_other`, `carrier_supplier`, `die_inspection`, `traceability`, `traceability_type`, `traceability_note`, `frame_and_ring_notice` | Evidenced | sheet3and4WaferPrepQfn.test.ts (sample sheet 4, backgrind / dicing) |
| Wafer prep (`wafer-prep`) | Standard processes (`acknowledge`) | 1 | `standard_processes` | Inferred | module seed comment (FigJam board), no sample sheet |
| Shipping and instructions (`shared-ending`) | Instructions (`instructions`) | 2 | `special_instructions`, `reject_disposition` | Inferred | module seed comment (FigJam board), no sample sheet |
| Shipping and instructions (`shared-ending`) | Shipping (`shipping`) | 18 | `shipping_method`, `account_number`, `label_file`, `multiple_addresses`, `ship_street`, `ship_city`, `ship_state`, `ship_postal_code`, `ship_country`, `ship_splits`, `excess_elsewhere`, `excess_which_address`, `excess_street`, `excess_city`, `excess_state`, `excess_postal_code`, `excess_country`, `notice_emails` | Inferred | module seed comment (FigJam board), no sample sheet |

## FM013: Standard assembly build sheet

17 module steps, 102 fields, 9 steps inferred.

| Module | Step | Fields | Field ids | Basis | Evidence |
|---|---|---|---|---|---|
| Start (`shared-start`) | Contacts (`contacts`) | 9 | `company_name`, `company_address`, `company_phone`, `company_email`, `your_name`, `your_email`, `your_phone`, `add_secondary`, `secondary_contacts` | Evidenced | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Order (`order`) | 6 | `payment_method`, `po_number`, `medical`, `dpas`, `dpas_rating`, `itar` | Inferred | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Delivery (`delivery`) | 2 | `delivery_speed`, `partial_shipments` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB) |
| Start (`shared-start`) | Measurements (`measurements`) | 1 | `default_unit` | Inferred | added for the portal to save picking a unit on every field; not on a source form |
| Furnished materials (`furnished-materials`) | Furnished materials (`materials`) | 2 | `sending_materials`, `materials_list` | Inferred | module seed comment (FigJam board), no sample sheet |
| Die info (`die-info`) | Die (`die`) | 4 | `die_length`, `die_width`, `die_thickness`, `pad_opening` | Evidenced | sheet1BgaFlipChip.test.ts (sample sheet 1, BGA flip chip); sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN) |
| Die info (`die-info`) | Die IDs (`ids`) | 1 | `die_ids` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Die info (`die-info`) | Die condition (`condition`) | 4 | `passivated`, `probed`, `die_features`, `air_bridge_drawing` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Die info (`die-info`) | Die traceability (`traceability`) | 3 | `traceability`, `traceability_type`, `traceability_note` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Package (`standard-package`) | Package (`package`) | 20 | `provider`, `pad_length`, `pad_width`, `package_height`, `decapsulation`, `package_type`, `package_type_other`, `package_description`, `project_name`, `pin_count`, `lead_pitch`, `die_per_package`, `wire_count`, `package_quantity`, `total_die_required`, `body_length`, `body_width`, `bga_balling`, `ball_size`, `ball_composition` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN) |
| Package (`standard-package`) | Photos and approval (`approvals`) | 5 | `photo_before_bonding`, `photo_before_sealing`, `first_article`, `first_article_email`, `first_article_phone` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB) |
| Wire bond (`wire-bond`) | Wire bond (`bonding`) | 12 | `bond_pad_metal`, `bond_pad_thickness`, `select_die_from`, `wafer_map_file`, `reticle_map_file`, `bonding_diagram`, `die_attach_decap`, `die_attach`, `waive_die_attach_measurements`, `wire_type`, `wire_size`, `special_requests` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN); sheet5and6Overmold.test.ts (sample sheets 5 and 6, overmold); bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250) |
| Sealing (`standard-sealing`) | Sealing (`sealing`) | 1 | `configurations` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN) |
| Sealing (`standard-sealing`) | Lead trim (`leads`) | 3 | `lead_trim`, `lead_length`, `outline_drawing` | Inferred | module seed comment (FigJam board), no sample sheet |
| Marking (`marking`) | Marking (`marking`) | 9 | `glass_lid_identification`, `pin1_mark`, `marking_type`, `hand_mark_text`, `artwork`, `marking_text`, `pin1_orientation`, `serialization`, `serialization_description` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Shipping and instructions (`shared-ending`) | Instructions (`instructions`) | 2 | `special_instructions`, `reject_disposition` | Inferred | module seed comment (FigJam board), no sample sheet |
| Shipping and instructions (`shared-ending`) | Shipping (`shipping`) | 18 | `shipping_method`, `account_number`, `label_file`, `multiple_addresses`, `ship_street`, `ship_city`, `ship_state`, `ship_postal_code`, `ship_country`, `ship_splits`, `excess_elsewhere`, `excess_which_address`, `excess_street`, `excess_city`, `excess_state`, `excess_postal_code`, `excess_country`, `notice_emails` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet5and6Overmold.test.ts (sample sheet 6, overmold QFN80) |

## FM046: Overmold assembly build sheet

15 module steps, 97 fields, 10 steps inferred.

| Module | Step | Fields | Field ids | Basis | Evidence |
|---|---|---|---|---|---|
| Start (`shared-start`) | Contacts (`contacts`) | 9 | `company_name`, `company_address`, `company_phone`, `company_email`, `your_name`, `your_email`, `your_phone`, `add_secondary`, `secondary_contacts` | Evidenced | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Order (`order`) | 6 | `payment_method`, `po_number`, `medical`, `dpas`, `dpas_rating`, `itar` | Inferred | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Delivery (`delivery`) | 2 | `delivery_speed`, `partial_shipments` | Inferred | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Measurements (`measurements`) | 1 | `default_unit` | Inferred | added for the portal to save picking a unit on every field; not on a source form |
| Furnished materials (`furnished-materials`) | Furnished materials (`materials`) | 2 | `sending_materials`, `materials_list` | Inferred | module seed comment (FigJam board), no sample sheet |
| Die info (`die-info`) | Die (`die`) | 4 | `die_length`, `die_width`, `die_thickness`, `pad_opening` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Die info (`die-info`) | Die IDs (`ids`) | 1 | `die_ids` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Die info (`die-info`) | Die condition (`condition`) | 4 | `passivated`, `probed`, `die_features`, `air_bridge_drawing` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Die info (`die-info`) | Die traceability (`traceability`) | 3 | `traceability`, `traceability_type`, `traceability_note` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Wire bond (`wire-bond`) | Wire bond (`bonding`) | 12 | `bond_pad_metal`, `bond_pad_thickness`, `select_die_from`, `wafer_map_file`, `reticle_map_file`, `bonding_diagram`, `die_attach_decap`, `die_attach`, `waive_die_attach_measurements`, `wire_type`, `wire_size`, `special_requests` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN); sheet5and6Overmold.test.ts (sample sheets 5 and 6, overmold); bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250) |
| Marking (`marking`) | Marking (`marking`) | 9 | `glass_lid_identification`, `pin1_mark`, `marking_type`, `hand_mark_text`, `artwork`, `marking_text`, `pin1_orientation`, `serialization`, `serialization_description` | Evidenced | sheet5and6Overmold.test.ts (sample sheet 6, overmold QFN80) |
| Package (`overmold-package`) | Package (`package`) | 19 | `provider`, `pad_length`, `pad_width`, `package_height`, `package_type`, `package_type_other`, `package_description`, `project_name`, `pin_count`, `lead_pitch`, `die_per_package`, `wire_count`, `package_quantity`, `total_die_required`, `body_length`, `body_width`, `body_thickness`, `body_thickness_other`, `lead_finish` | Evidenced | sheet5and6Overmold.test.ts (sample sheets 5 and 6, overmold) |
| Package (`overmold-package`) | Photos and approval (`approvals`) | 5 | `photo_before_bonding`, `photo_before_molding`, `first_article`, `first_article_email`, `first_article_phone` | Inferred | module seed comment (FigJam board), no sample sheet |
| Shipping and instructions (`shared-ending`) | Instructions (`instructions`) | 2 | `special_instructions`, `reject_disposition` | Inferred | module seed comment (FigJam board), no sample sheet |
| Shipping and instructions (`shared-ending`) | Shipping (`shipping`) | 18 | `shipping_method`, `account_number`, `label_file`, `multiple_addresses`, `ship_street`, `ship_city`, `ship_state`, `ship_postal_code`, `ship_country`, `ship_splits`, `excess_elsewhere`, `excess_which_address`, `excess_street`, `excess_city`, `excess_state`, `excess_postal_code`, `excess_country`, `notice_emails` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet5and6Overmold.test.ts (sample sheet 6, overmold QFN80) |

## FM183: BGA, flip chip and COB assembly build sheet

18 module steps, 112 fields, 11 steps inferred.

| Module | Step | Fields | Field ids | Basis | Evidence |
|---|---|---|---|---|---|
| Start (`shared-start`) | Contacts (`contacts`) | 9 | `company_name`, `company_address`, `company_phone`, `company_email`, `your_name`, `your_email`, `your_phone`, `add_secondary`, `secondary_contacts` | Evidenced | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Order (`order`) | 6 | `payment_method`, `po_number`, `medical`, `dpas`, `dpas_rating`, `itar` | Inferred | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Delivery (`delivery`) | 2 | `delivery_speed`, `partial_shipments` | Inferred | QP planning notes 2026-10-06: the header is the same on every sheet |
| Start (`shared-start`) | Measurements (`measurements`) | 1 | `default_unit` | Inferred | added for the portal to save picking a unit on every field; not on a source form |
| Furnished materials (`furnished-materials`) | Furnished materials (`materials`) | 2 | `sending_materials`, `materials_list` | Inferred | module seed comment (FigJam board), no sample sheet |
| Die info (`die-info`) | Die (`die`) | 4 | `die_length`, `die_width`, `die_thickness`, `pad_opening` | Evidenced | sheet1BgaFlipChip.test.ts (sample sheet 1, BGA flip chip); sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN) |
| Die info (`die-info`) | Die IDs (`ids`) | 1 | `die_ids` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Die info (`die-info`) | Die condition (`condition`) | 4 | `passivated`, `probed`, `die_features`, `air_bridge_drawing` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Die info (`die-info`) | Die traceability (`traceability`) | 3 | `traceability`, `traceability_type`, `traceability_note` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Wire bond (`wire-bond`) | Wire bond (`bonding`) | 12 | `bond_pad_metal`, `bond_pad_thickness`, `select_die_from`, `wafer_map_file`, `reticle_map_file`, `bonding_diagram`, `die_attach_decap`, `die_attach`, `waive_die_attach_measurements`, `wire_type`, `wire_size`, `special_requests` | Evidenced | sheet2StandardCob.test.ts (sample sheet 2, standard COB); sheet3and4WaferPrepQfn.test.ts (sample sheet 3, standard 64VQFN); sheet5and6Overmold.test.ts (sample sheets 5 and 6, overmold); bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250) |
| Marking (`marking`) | Marking (`marking`) | 9 | `glass_lid_identification`, `pin1_mark`, `marking_type`, `hand_mark_text`, `artwork`, `marking_text`, `pin1_orientation`, `serialization`, `serialization_description` | Inferred | BUILD_SHEET_FLOW layouts in buildSheet.ts (FigJam board) |
| Assembly type (`bga-assembly-type`) | Assembly type (`assembly`) | 2 | `project_name`, `assembly_type` | Evidenced | sheet1BgaFlipChip.test.ts (sample sheet 1, BGA flip chip); bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250) |
| Package (`bga-package`) | Package (`package`) | 23 | `package_type`, `package_type_other`, `package_drawing`, `backside_components`, `provider`, `decapsulation`, `substrates_singulated`, `outline_drawing_number`, `outline_drawing`, `package_size`, `bga_balling`, `ball_composition`, `ball_size`, `pitch`, `die_per_package`, `connection_count`, `package_quantity`, `total_die_required`, `package_description`, `photos`, `first_article`, `first_article_email`, `first_article_phone` | Evidenced | sheet1BgaFlipChip.test.ts (sample sheet 1, BGA flip chip); bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250) |
| Flip chip (`bga-flip-chip`) | Flip chip (`flip_chip`) | 8 | `bump_metallurgy`, `bump_diameter`, `bump_height`, `orientation_drawing`, `underfill`, `temperature_limit`, `max_temperature`, `flip_chip_method` | Evidenced | sheet1BgaFlipChip.test.ts (sample sheet 1, BGA flip chip); bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250) |
| SMT (`bga-smt`) | SMT (`smt`) | 3 | `components_provider`, `bill_of_materials`, `layout_diagram` | Evidenced | bgaAssemblyTypeFirst.test.ts (QP email 2026-11-23, #250) |
| Sealing (`bga-sealing`) | Sealing (`sealing`) | 3 | `seals`, `frame_od`, `moldcap_thickness` | Inferred | module seed comment (FigJam board), no sample sheet |
| Shipping and instructions (`shared-ending`) | Instructions (`instructions`) | 2 | `special_instructions`, `reject_disposition` | Inferred | module seed comment (FigJam board), no sample sheet |
| Shipping and instructions (`shared-ending`) | Shipping (`shipping`) | 18 | `shipping_method`, `account_number`, `label_file`, `multiple_addresses`, `ship_street`, `ship_city`, `ship_state`, `ship_postal_code`, `ship_country`, `ship_splits`, `excess_elsewhere`, `excess_which_address`, `excess_street`, `excess_city`, `excess_state`, `excess_postal_code`, `excess_country`, `notice_emails` | Inferred | module seed comment (FigJam board), no sample sheet |

## Not yet verified at field level

This mapping is at module and step level. The blank FM015, FM013, FM046 and FM183 PDFs are not in the repo, so no
field is matched to a line on a paper form yet, and a paper question with no field in the build sheet would not show
up here. To close this, add the four blank PDFs, map each paper question to a field id, and list paper questions the
build sheet leaves out on purpose. Until then the SOW row stays Partial (`docs/adr/0001-phase-ii-sow-alignment.md`, row 2).

## Open questions for QP

- Form numbers: the project records name FM046 as the overmold sheet and FM183 as the BGA, flip chip and COB sheet,
  and this mapping follows them. The headers of `sheet1BgaFlipChip.test.ts` and `sheet5and6Overmold.test.ts` say the
  opposite (FM046 BGA, FM183 overmold). Confirm against the blank PDFs and fix whichever is wrong.
- Every inferred row above: confirm the paper form asks it (for example lead trim on FM013, mold photos on FM046,
  seal methods on FM183, shipping on FM015 and FM183).
