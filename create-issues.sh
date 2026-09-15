#!/bin/bash

# Phase 1: Core Form Infrastructure (Milestone 6)

echo "Creating Issue #1: Multi-Step Form Framework..."
gh issue create --title "Multi-Step Form Framework" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Create reusable multi-step form infrastructure with navigation, validation, and draft persistence.

## Acceptance Criteria
- [ ] Multi-step navigation (next, previous, jump to step)
- [ ] Per-step validation
- [ ] Draft autosave every 30 seconds
- [ ] Resume from draft capability
- [ ] Progress indicator
- [ ] Conditional step rendering
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Components
- \`MultiStepForm.tsx\`
- \`FormStep.tsx\`
- \`FormProgress.tsx\`
- \`useFormDraft.ts\`
- \`useMultiStep.ts\`

## TDD Approach
- Test seam: Multi-step form public interface
- Vertical slices: Navigation → Validation → Draft → Resume

## Estimate
2 weeks"

echo "Creating Issue #2: Universal Unit Conversion System..."
gh issue create --title "Universal Unit Conversion System" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Create a universal unit conversion system that allows users to select their preferred unit of measurement and automatically displays conversions to all other supported units.

## Problem
Different customers use different units (microns, mils, mm, inches). Currently, users must manually convert between units, leading to errors and confusion.

## Solution
When a user enters a value and selects a unit, the system automatically calculates and displays the equivalent values in all other supported units.

## Example UI
\`\`\`
Street Width: [100] [Microns ▼]

Conversions:
- 100 microns
- 3.937 mils
- 0.1 mm
- 0.00394 inches
\`\`\`

## Acceptance Criteria
- [ ] Dropdown to select primary unit (microns, mils, mm, inches)
- [ ] Auto-calculate conversions when value entered
- [ ] Display all conversions in real-time
- [ ] Support for common semiconductor units (microns, mils, mm, inches, nm)
- [ ] Precision handling (appropriate decimal places per unit)
- [ ] Validation respects selected unit
- [ ] Form submission stores both value and unit
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Components
- \`UnitConverter.tsx\`
- \`UnitSelect.tsx\`
- \`ConversionDisplay.tsx\`
- \`useUnitConversion.ts\`
- \`unitConversions.ts\`

## Conversion Formulas
\`\`\`typescript
const CONVERSIONS = {
  microns: 1,
  mils: 0.0254 * 1000,
  mm: 1000,
  inches: 25400,
  nm: 0.001
};
\`\`\`

## Estimate
1 week"

echo "Creating Issue #3: Service Type Selection Mechanism..."
gh issue create --title "Service Type Selection Mechanism" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Implement checkbox-based service selection where customers choose which services they need, and only selected service sections appear in the form.

## Acceptance Criteria
- [ ] Checkbox list of 5 service types (back grinding, dicing, 3 assembly types, OCPP/OMPP)
- [ ] Only selected services show in form
- [ ] Can change selections and form updates dynamically
- [ ] Selections saved in draft
- [ ] At least one service must be selected
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Components
- \`ServiceSelector.tsx\`
- \`useServiceSelection.ts\`

## Estimate
1 week"

echo "Creating Issue #16: Cross-Sheet Validation Engine..."
gh issue create --title "Cross-Sheet Validation Engine" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Create validation engine that can validate fields across different service type sheets.

## Example
Die thickness (dicing sheet) ≤ overall package height (assembly sheet)

## Acceptance Criteria
- [ ] Validate fields across different sheets
- [ ] Real-time validation as user types
- [ ] Clear error messaging for cross-sheet errors
- [ ] Can save draft with cross-sheet validation errors
- [ ] Cannot submit with cross-sheet validation errors
- [ ] 100% test coverage

## Components
- \`CrossSheetValidator.ts\`
- \`ValidationRuleEngine.ts\`

## Estimate
3 weeks"

echo "Creating Issue #17: Auto-Calculation Engine..."
gh issue create --title "Auto-Calculation Engine" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Create calculation engine that auto-populates fields based on formulas.

## Example
X index + street width = final dimension (auto-populate when 2 of 3 entered)

## Acceptance Criteria
- [ ] Auto-calculate when dependencies filled
- [ ] Support for basic operators (+, -, *, /)
- [ ] Support for functions (min, max, round, etc.)
- [ ] Manual override capability
- [ ] Warn if manual entry doesn't match calculation
- [ ] Real-time calculation as user types
- [ ] 100% test coverage

## Components
- \`CalculationEngine.ts\`
- \`FormulaParser.ts\`

## Estimate
2 weeks"

echo "Creating Issue #18: Dicing Sheet Implementation..."
gh issue create --title "Dicing Sheet Implementation" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Implement dicing service type sheet with street width validation and auto-calculation.

## Acceptance Criteria
- [ ] All dicing fields (from mapping session)
- [ ] Street width validation (min 45 microns)
- [ ] X index + street width + final dimension auto-calc
- [ ] Unit conversion support
- [ ] 100% test coverage

## Dependencies
- Issue #2 (Unit Conversion)
- Issue #17 (Auto-Calculation)

## Estimate
1 week"

echo "Creating Issue #19: Assembly Sheet Implementation..."
gh issue create --title "Assembly Sheet Implementation" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Implement assembly service type sheet with package supplier branch logic.

## Acceptance Criteria
- [ ] All assembly fields (from mapping session)
- [ ] Package supplier selection (QP vs Customer)
- [ ] Conditional fields based on supplier
- [ ] Nested conditional logic
- [ ] Unit conversion support
- [ ] 100% test coverage

## Dependencies
- Issue #2 (Unit Conversion)
- Issue #3 (Service Selection)

## Estimate
1 week"

echo "Creating Issue #20: Back Grinding Sheet Implementation..."
gh issue create --title "Back Grinding Sheet Implementation" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:high,tdd" --body "## Description
Implement back grinding service type sheet.

## Acceptance Criteria
- [ ] All back grinding fields (from mapping session)
- [ ] Final die thickness field
- [ ] Cross-sheet validation with assembly
- [ ] Unit conversion support
- [ ] 100% test coverage

## Dependencies
- Issue #2 (Unit Conversion)
- Issue #16 (Cross-Sheet Validation)

## Estimate
1 week"

echo "Creating Issue #22: SharePoint Integration..."
gh issue create --title "SharePoint Integration" --milestone "Phase 1: Core Form Infrastructure" --label "enhancement,priority:medium,integration" --body "## Description
Send form submissions to SharePoint for Phase 1 delivery.

## Acceptance Criteria
- [ ] Connect to SharePoint API
- [ ] Upload submission as PDF
- [ ] Upload attachments
- [ ] Organize by customer/account
- [ ] Error handling and retry logic
- [ ] Audit logging

## Estimate
1 week"

# Phase 2: Form Builder MVP (Milestone 7)

echo "Creating Issue #4: Form Schema Renderer..."
gh issue create --title "Form Schema Renderer" --milestone "Phase 2: Form Builder MVP" --label "enhancement,priority:high,tdd,form-builder" --body "## Description
Create dynamic form renderer that reads JSON schemas and renders forms using existing form components.

## Acceptance Criteria
- [ ] Parse JSON form schema
- [ ] Render all field types (text, number, select, radio, checkbox, textarea, file, date)
- [ ] Apply validation rules from schema
- [ ] Section grouping
- [ ] Conditional visibility (show/hide sections based on conditions)
- [ ] Support for nested conditions (and/or logic)
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Components
- \`SchemaRenderer.tsx\`
- \`FieldRenderer.tsx\`
- \`SectionRenderer.tsx\`
- \`ConditionEvaluator.ts\`
- \`ValidationEngine.ts\`

## Estimate
2 weeks"

echo "Creating Issue #5: Form Schema Database & API..."
gh issue create --title "Form Schema Database & API" --milestone "Phase 2: Form Builder MVP" --label "enhancement,priority:high,backend,tdd" --body "## Description
Create database schema and API endpoints for storing and managing form schemas.

## Acceptance Criteria
- [ ] Database tables (form_schemas, form_schema_versions)
- [ ] RLS policies (only QP team can edit)
- [ ] API endpoints (list, get, create, update, delete, versions, rollback)
- [ ] Version history on every update
- [ ] Audit logging
- [ ] 100% test coverage

## Estimate
1 week"

echo "Creating Issue #6: Form Editor UI - Form Management..."
gh issue create --title "Form Editor UI - Form Management" --milestone "Phase 2: Form Builder MVP" --label "enhancement,priority:high,ui,tdd,form-builder" --body "## Description
Create UI for listing, creating, and managing forms.

## Acceptance Criteria
- [ ] List all forms (table view)
- [ ] Search and filter forms
- [ ] Create new form (from template or blank)
- [ ] Edit form metadata (title, description)
- [ ] Delete form (with confirmation)
- [ ] Duplicate form
- [ ] View version history
- [ ] Rollback to previous version
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Components
- \`FormList.tsx\`
- \`FormListItem.tsx\`
- \`FormCreateDialog.tsx\`
- \`FormMetadataEditor.tsx\`
- \`VersionHistory.tsx\`

## Estimate
1 week"

echo "Creating Issue #7: Form Editor UI - Field Management..."
gh issue create --title "Form Editor UI - Field Management" --milestone "Phase 2: Form Builder MVP" --label "enhancement,priority:high,ui,tdd,form-builder" --body "## Description
Create UI for adding, editing, removing, and reordering fields within forms.

## Acceptance Criteria
- [ ] Add field to section (from field type palette)
- [ ] Edit field properties (label, type, validation, help text, etc.)
- [ ] Remove field (with confirmation)
- [ ] Reorder fields (up/down buttons - no drag-drop in MVP)
- [ ] Add/remove sections
- [ ] Edit section properties (title, description, condition)
- [ ] Field validation preview
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Components
- \`FieldEditor.tsx\`
- \`FieldList.tsx\`
- \`FieldTypePalette.tsx\`
- \`FieldPropertyEditor.tsx\`
- \`SectionEditor.tsx\`
- \`ConditionEditor.tsx\`

## Estimate
2 weeks"

echo "Creating Issue #8: Form Editor UI - Live Preview..."
gh issue create --title "Form Editor UI - Live Preview" --milestone "Phase 2: Form Builder MVP" --label "enhancement,priority:medium,ui,tdd,form-builder" --body "## Description
Create live preview that shows form exactly as customers will see it, updating in real-time as schema is edited.

## Acceptance Criteria
- [ ] Split-pane view (editor on left, preview on right)
- [ ] Preview updates in real-time as schema changes
- [ ] Preview matches customer view exactly
- [ ] Can interact with preview (fill fields, trigger conditions)
- [ ] Preview shows validation errors
- [ ] Responsive preview (mobile/tablet/desktop)
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Components
- \`FormPreview.tsx\`
- \`PreviewPane.tsx\`
- \`EditorLayout.tsx\`

## Estimate
1 week"

echo "Creating Issue #9: Form Templates..."
gh issue create --title "Form Templates" --milestone "Phase 2: Form Builder MVP" --label "enhancement,priority:medium,form-builder" --body "## Description
Create pre-built form templates for common use cases to speed up form creation.

## Acceptance Criteria
- [ ] Template library (dicing, assembly, back grinding, etc.)
- [ ] Create form from template
- [ ] Templates include common fields and validation
- [ ] Templates are customizable after creation
- [ ] Template preview before creation

## Templates
1. Dicing Sheet Template
2. Assembly Sheet Template
3. Back Grinding Sheet Template
4. OCPP/OMPP Sheet Template
5. Blank Template

## Estimate
3 days"

echo "Creating Issue #10: Form Builder Documentation & Training..."
gh issue create --title "Form Builder Documentation & Training" --milestone "Phase 2: Form Builder MVP" --label "documentation,priority:medium,form-builder" --body "## Description
Create comprehensive documentation and training materials for QP team to use the form builder.

## Deliverables
- [ ] User guide (step-by-step instructions)
- [ ] Video walkthrough (screen recording)
- [ ] Field type reference (all supported field types)
- [ ] Validation rules reference
- [ ] Conditional logic guide
- [ ] Best practices guide
- [ ] Troubleshooting guide
- [ ] FAQ

## Estimate
1 week"

# Phase 3: Advanced Features (Milestone 8)

echo "Creating Issue #11: Drag-and-Drop Field Reordering..."
gh issue create --title "Drag-and-Drop Field Reordering" --milestone "Phase 3: Advanced Features" --label "enhancement,priority:low,ui,form-builder" --body "## Description
Add drag-and-drop capability for reordering fields and sections in the form editor.

## Acceptance Criteria
- [ ] Drag fields to reorder within section
- [ ] Drag sections to reorder
- [ ] Drag fields between sections
- [ ] Visual feedback during drag
- [ ] Keyboard alternative for accessibility
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

## Library
dnd-kit (modern, accessible, performant)

## Estimate
1 week"

echo "Creating Issue #12: Cross-Sheet Validation Editor..."
gh issue create --title "Cross-Sheet Validation Editor" --milestone "Phase 3: Advanced Features" --label "enhancement,priority:medium,form-builder" --body "## Description
Visual editor for creating cross-sheet validation rules (e.g., die thickness from dicing ≤ package height from assembly).

## Acceptance Criteria
- [ ] Visual rule builder UI
- [ ] Select source field (from any form)
- [ ] Select comparison operator
- [ ] Select target field (from any form)
- [ ] Test validation rule
- [ ] Custom error messages
- [ ] 100% test coverage

## Estimate
2 weeks"

echo "Creating Issue #13: Auto-Calculation Formula Editor..."
gh issue create --title "Auto-Calculation Formula Editor" --milestone "Phase 3: Advanced Features" --label "enhancement,priority:medium,form-builder" --body "## Description
Visual editor for creating auto-calculation formulas (e.g., X index + street width = final dimension).

## Acceptance Criteria
- [ ] Visual formula builder UI
- [ ] Field picker for dependencies
- [ ] Support for basic operators (+, -, *, /)
- [ ] Support for functions (min, max, round, etc.)
- [ ] Formula validation
- [ ] Test formula with sample values
- [ ] 100% test coverage

## Estimate
2 weeks"

echo "Creating Issue #14: Custom Field Types..."
gh issue create --title "Custom Field Types" --milestone "Phase 3: Advanced Features" --label "enhancement,priority:low,form-builder" --body "## Description
Allow QP team to define custom field types with specific validation and behavior.

## Acceptance Criteria
- [ ] Define new field type
- [ ] Custom validation logic
- [ ] Custom rendering
- [ ] Reusable across forms
- [ ] Field type library

## Estimate
3 weeks"

echo "Creating Issue #15: Form Analytics & Insights..."
gh issue create --title "Form Analytics & Insights" --milestone "Phase 3: Advanced Features" --label "enhancement,priority:low,analytics" --body "## Description
Analytics dashboard showing form usage, completion rates, and common errors.

## Acceptance Criteria
- [ ] Form submission count
- [ ] Completion rate (started vs. completed)
- [ ] Average time to complete
- [ ] Most common validation errors
- [ ] Field-level analytics (which fields cause errors)
- [ ] Customer-level analytics (which customers submit most)

## Estimate
2 weeks"

echo "Creating Issue #21: OCPP/OMPP Sheet Implementation..."
gh issue create --title "OCPP/OMPP Sheet Implementation" --milestone "Phase 3: Advanced Features" --label "enhancement,priority:medium,tdd" --body "## Description
Implement OCPP/OMPP service type sheet.

## Acceptance Criteria
- [ ] All OCPP/OMPP fields (from mapping session)
- [ ] Unit conversion support
- [ ] 100% test coverage

## Dependencies
- Issue #2 (Unit Conversion)

## Estimate
1 week"

echo "Creating Issue #23: QP Team Editing Capability..."
gh issue create --title "QP Team Editing Capability" --milestone "Phase 3: Advanced Features" --label "enhancement,priority:low,permissions" --body "## Description
Allow QP team to edit customer submissions with audit trail.

## Acceptance Criteria
- [ ] QP team can view all submissions
- [ ] QP team can edit submissions
- [ ] Audit log of all edits (who, when, what changed)
- [ ] Customer notification of edits (optional)
- [ ] Edit reason field (required)
- [ ] Version history of submissions

## Estimate
2 weeks"

echo "All issues created successfully!"
