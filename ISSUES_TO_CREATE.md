# GitHub Issues to Create

## Phase 1: Core Form Infrastructure (Milestone 6)

### Issue #1: Multi-Step Form Framework
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 2 weeks

**Description**:
Create reusable multi-step form infrastructure with navigation, validation, and draft persistence.

**Acceptance Criteria**:
- [ ] Multi-step navigation (next, previous, jump to step)
- [ ] Per-step validation
- [ ] Draft autosave every 30 seconds
- [ ] Resume from draft capability
- [ ] Progress indicator
- [ ] Conditional step rendering
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

**Components**:
- `MultiStepForm.tsx`
- `FormStep.tsx`
- `FormProgress.tsx`
- `useFormDraft.ts`
- `useMultiStep.ts`

**TDD Approach**:
- Test seam: Multi-step form public interface
- Vertical slices: Navigation → Validation → Draft → Resume

---

### Issue #2: Universal Unit Conversion System
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 1 week

**Description**:
Create a universal unit conversion system that allows users to select their preferred unit of measurement and automatically displays conversions to all other supported units.

**Problem**:
Different customers use different units (microns, mils, mm, inches). Currently, users must manually convert between units, leading to errors and confusion.

**Solution**:
When a user enters a value and selects a unit, the system automatically calculates and displays the equivalent values in all other supported units.

**Example UI**:
```
Street Width: [100] [Microns ▼]

Conversions:
- 100 microns
- 3.937 mils
- 0.1 mm
- 0.00394 inches
```

**Acceptance Criteria**:
- [ ] Dropdown to select primary unit (microns, mils, mm, inches)
- [ ] Auto-calculate conversions when value entered
- [ ] Display all conversions in real-time
- [ ] Support for common semiconductor units:
  - Microns (μm)
  - Mils (thousandths of an inch)
  - Millimeters (mm)
  - Inches (in)
  - Nanometers (nm) - optional
- [ ] Precision handling (appropriate decimal places per unit)
- [ ] Validation respects selected unit
- [ ] Form submission stores both value and unit
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

**Components**:
- `UnitConverter.tsx` - Main conversion component
- `UnitSelect.tsx` - Unit dropdown selector
- `ConversionDisplay.tsx` - Shows all conversions
- `useUnitConversion.ts` - Conversion logic hook
- `unitConversions.ts` - Conversion constants and functions

**Conversion Formulas**:
```typescript
// Base unit: microns (μm)
const CONVERSIONS = {
  microns: 1,
  mils: 0.0254 * 1000, // 1 mil = 25.4 microns
  mm: 1000, // 1 mm = 1000 microns
  inches: 25400, // 1 inch = 25,400 microns
  nm: 0.001 // 1 nm = 0.001 microns
};
```

**TDD Approach**:
- Test seam: Unit conversion public interface
- Vertical slices:
  1. Convert microns to mils
  2. Convert mils to microns
  3. Convert mm to all units
  4. Display all conversions
  5. Validate in selected unit
  6. Store value + unit

**Example Tests**:
```typescript
describe('UnitConverter', () => {
  it('converts 100 microns to mils', () => {
    expect(convertUnits(100, 'microns', 'mils')).toBe(3.937);
  });

  it('displays all conversions when value entered', () => {
    render(<UnitConverter value={100} unit="microns" />);
    expect(screen.getByText('100 microns')).toBeInTheDocument();
    expect(screen.getByText('3.937 mils')).toBeInTheDocument();
    expect(screen.getByText('0.1 mm')).toBeInTheDocument();
  });

  it('validates minimum value in selected unit', () => {
    // Street width min: 45 microns
    const { result } = renderHook(() => 
      useUnitConversion({ min: 45, unit: 'microns' })
    );
    
    expect(result.current.validate(40, 'microns')).toBe(false);
    expect(result.current.validate(1.77, 'mils')).toBe(false); // < 45 microns
    expect(result.current.validate(50, 'microns')).toBe(true);
  });
});
```

**Integration with Existing Forms**:
- Replace simple number inputs with `UnitConverter` component
- Update validation to respect selected unit
- Update form schema to store `{ value: number, unit: string }`

---

### Issue #3: Service Type Selection Mechanism
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 1 week

**Description**:
Implement checkbox-based service selection where customers choose which services they need, and only selected service sections appear in the form.

**Acceptance Criteria**:
- [ ] Checkbox list of 5 service types (back grinding, dicing, 3 assembly types, OCPP/OMPP)
- [ ] Only selected services show in form
- [ ] Can change selections and form updates dynamically
- [ ] Selections saved in draft
- [ ] At least one service must be selected
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

**Components**:
- `ServiceSelector.tsx`
- `useServiceSelection.ts`

**TDD Approach**:
- Test seam: Service selection public interface
- Vertical slices: Checkbox selection → Dynamic form update → Draft persistence

---

## Phase 2: Form Builder MVP (Milestone 7)

### Issue #4: Form Schema Renderer
**Milestone**: Phase 2: Form Builder MVP
**Labels**: enhancement, priority:high, tdd, form-builder
**Estimate**: 2 weeks

**Description**:
Create dynamic form renderer that reads JSON schemas and renders forms using existing form components.

**Acceptance Criteria**:
- [ ] Parse JSON form schema
- [ ] Render all field types (text, number, select, radio, checkbox, textarea, file, date)
- [ ] Apply validation rules from schema
- [ ] Section grouping
- [ ] Conditional visibility (show/hide sections based on conditions)
- [ ] Support for nested conditions (and/or logic)
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

**Components**:
- `SchemaRenderer.tsx`
- `FieldRenderer.tsx`
- `SectionRenderer.tsx`
- `ConditionEvaluator.ts`
- `ValidationEngine.ts`

**TDD Approach**:
- Test seam: Schema renderer public interface
- Vertical slices:
  1. Render text field from schema
  2. Render number field with validation
  3. Render section with multiple fields
  4. Conditional section visibility
  5. Nested conditions
  6. All field types

---

### Issue #5: Form Schema Database & API
**Milestone**: Phase 2: Form Builder MVP
**Labels**: enhancement, priority:high, backend, tdd
**Estimate**: 1 week

**Description**:
Create database schema and API endpoints for storing and managing form schemas.

**Acceptance Criteria**:
- [ ] Database tables (form_schemas, form_schema_versions)
- [ ] RLS policies (only QP team can edit)
- [ ] API endpoints:
  - GET /api/forms - List all forms
  - GET /api/forms/:id - Get form schema
  - POST /api/forms - Create new form
  - PATCH /api/forms/:id - Update form
  - DELETE /api/forms/:id - Delete form
  - GET /api/forms/:id/versions - Get version history
  - POST /api/forms/:id/rollback - Rollback to version
- [ ] Version history on every update
- [ ] Audit logging
- [ ] 100% test coverage

**Database Schema**:
```sql
CREATE TABLE form_schemas (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_id TEXT UNIQUE NOT NULL,
  version INTEGER NOT NULL DEFAULT 1,
  title TEXT NOT NULL,
  description TEXT,
  schema JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE form_schema_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_schema_id UUID REFERENCES form_schemas(id),
  version INTEGER NOT NULL,
  schema JSONB NOT NULL,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT NOW()
);
```

**TDD Approach**:
- Test seam: API endpoints
- Vertical slices: Create → Read → Update → Delete → Version history

---

### Issue #6: Form Editor UI - Form Management
**Milestone**: Phase 2: Form Builder MVP
**Labels**: enhancement, priority:high, ui, tdd, form-builder
**Estimate**: 1 week

**Description**:
Create UI for listing, creating, and managing forms.

**Acceptance Criteria**:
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

**Components**:
- `FormList.tsx`
- `FormListItem.tsx`
- `FormCreateDialog.tsx`
- `FormMetadataEditor.tsx`
- `VersionHistory.tsx`

**TDD Approach**:
- Test seam: Form management UI
- Vertical slices: List → Create → Edit → Delete → Version history

---

### Issue #7: Form Editor UI - Field Management
**Milestone**: Phase 2: Form Builder MVP
**Labels**: enhancement, priority:high, ui, tdd, form-builder
**Estimate**: 2 weeks

**Description**:
Create UI for adding, editing, removing, and reordering fields within forms.

**Acceptance Criteria**:
- [ ] Add field to section (from field type palette)
- [ ] Edit field properties (label, type, validation, help text, etc.)
- [ ] Remove field (with confirmation)
- [ ] Reorder fields (up/down buttons - no drag-drop in MVP)
- [ ] Add/remove sections
- [ ] Edit section properties (title, description, condition)
- [ ] Field validation preview
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

**Components**:
- `FieldEditor.tsx`
- `FieldList.tsx`
- `FieldTypePalette.tsx`
- `FieldPropertyEditor.tsx`
- `SectionEditor.tsx`
- `ConditionEditor.tsx`

**TDD Approach**:
- Test seam: Field management UI
- Vertical slices:
  1. Add field
  2. Edit field properties
  3. Remove field
  4. Reorder fields
  5. Add section
  6. Edit section condition

---

### Issue #8: Form Editor UI - Live Preview
**Milestone**: Phase 2: Form Builder MVP
**Labels**: enhancement, priority:medium, ui, tdd, form-builder
**Estimate**: 1 week

**Description**:
Create live preview that shows form exactly as customers will see it, updating in real-time as schema is edited.

**Acceptance Criteria**:
- [ ] Split-pane view (editor on left, preview on right)
- [ ] Preview updates in real-time as schema changes
- [ ] Preview matches customer view exactly
- [ ] Can interact with preview (fill fields, trigger conditions)
- [ ] Preview shows validation errors
- [ ] Responsive preview (mobile/tablet/desktop)
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

**Components**:
- `FormPreview.tsx`
- `PreviewPane.tsx`
- `EditorLayout.tsx`

**TDD Approach**:
- Test seam: Preview component
- Vertical slices: Render preview → Real-time updates → Interactive preview

---

### Issue #9: Form Templates
**Milestone**: Phase 2: Form Builder MVP
**Labels**: enhancement, priority:medium, form-builder
**Estimate**: 3 days

**Description**:
Create pre-built form templates for common use cases to speed up form creation.

**Acceptance Criteria**:
- [ ] Template library (dicing, assembly, back grinding, etc.)
- [ ] Create form from template
- [ ] Templates include common fields and validation
- [ ] Templates are customizable after creation
- [ ] Template preview before creation

**Templates**:
1. Dicing Sheet Template
2. Assembly Sheet Template
3. Back Grinding Sheet Template
4. OCPP/OMPP Sheet Template
5. Blank Template

**TDD Approach**:
- Test seam: Template creation
- Vertical slices: Load template → Customize → Create form

---

### Issue #10: Form Builder Documentation & Training
**Milestone**: Phase 2: Form Builder MVP
**Labels**: documentation, priority:medium, form-builder
**Estimate**: 1 week

**Description**:
Create comprehensive documentation and training materials for QP team to use the form builder.

**Deliverables**:
- [ ] User guide (step-by-step instructions)
- [ ] Video walkthrough (screen recording)
- [ ] Field type reference (all supported field types)
- [ ] Validation rules reference
- [ ] Conditional logic guide
- [ ] Best practices guide
- [ ] Troubleshooting guide
- [ ] FAQ

**Format**:
- Written documentation in Markdown
- Video tutorials (5-10 minutes each)
- Interactive examples

---

## Phase 3: Advanced Features (Milestone 8)

### Issue #11: Drag-and-Drop Field Reordering
**Milestone**: Phase 3: Advanced Features
**Labels**: enhancement, priority:low, ui, form-builder
**Estimate**: 1 week

**Description**:
Add drag-and-drop capability for reordering fields and sections in the form editor.

**Acceptance Criteria**:
- [ ] Drag fields to reorder within section
- [ ] Drag sections to reorder
- [ ] Drag fields between sections
- [ ] Visual feedback during drag
- [ ] Keyboard alternative for accessibility
- [ ] 100% test coverage
- [ ] WCAG 2.1 AA compliance

**Library**: dnd-kit (modern, accessible, performant)

---

### Issue #12: Cross-Sheet Validation Editor
**Milestone**: Phase 3: Advanced Features
**Labels**: enhancement, priority:medium, form-builder
**Estimate**: 2 weeks

**Description**:
Visual editor for creating cross-sheet validation rules (e.g., die thickness from dicing ≤ package height from assembly).

**Acceptance Criteria**:
- [ ] Visual rule builder UI
- [ ] Select source field (from any form)
- [ ] Select comparison operator
- [ ] Select target field (from any form)
- [ ] Test validation rule
- [ ] Custom error messages
- [ ] 100% test coverage

---

### Issue #13: Auto-Calculation Formula Editor
**Milestone**: Phase 3: Advanced Features
**Labels**: enhancement, priority:medium, form-builder
**Estimate**: 2 weeks

**Description**:
Visual editor for creating auto-calculation formulas (e.g., X index + street width = final dimension).

**Acceptance Criteria**:
- [ ] Visual formula builder UI
- [ ] Field picker for dependencies
- [ ] Support for basic operators (+, -, *, /)
- [ ] Support for functions (min, max, round, etc.)
- [ ] Formula validation
- [ ] Test formula with sample values
- [ ] 100% test coverage

---

### Issue #14: Custom Field Types
**Milestone**: Phase 3: Advanced Features
**Labels**: enhancement, priority:low, form-builder
**Estimate**: 3 weeks

**Description**:
Allow QP team to define custom field types with specific validation and behavior.

**Acceptance Criteria**:
- [ ] Define new field type
- [ ] Custom validation logic
- [ ] Custom rendering
- [ ] Reusable across forms
- [ ] Field type library

---

### Issue #15: Form Analytics & Insights
**Milestone**: Phase 3: Advanced Features
**Labels**: enhancement, priority:low, analytics
**Estimate**: 2 weeks

**Description**:
Analytics dashboard showing form usage, completion rates, and common errors.

**Acceptance Criteria**:
- [ ] Form submission count
- [ ] Completion rate (started vs. completed)
- [ ] Average time to complete
- [ ] Most common validation errors
- [ ] Field-level analytics (which fields cause errors)
- [ ] Customer-level analytics (which customers submit most)

---

## Additional Issues

### Issue #16: Cross-Sheet Validation Engine
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 3 weeks

**Description**:
Create validation engine that can validate fields across different service type sheets.

**Example**: Die thickness (dicing sheet) ≤ overall package height (assembly sheet)

**Acceptance Criteria**:
- [ ] Validate fields across different sheets
- [ ] Real-time validation as user types
- [ ] Clear error messaging for cross-sheet errors
- [ ] Can save draft with cross-sheet validation errors
- [ ] Cannot submit with cross-sheet validation errors
- [ ] 100% test coverage

**Components**:
- `CrossSheetValidator.ts`
- `ValidationRuleEngine.ts`

**TDD Approach**:
- Test seam: Cross-sheet validation public interface
- Vertical slices:
  1. Simple cross-sheet validation (field A ≤ field B)
  2. Complex cross-sheet validation (multiple conditions)
  3. Real-time validation
  4. Error messaging

---

### Issue #17: Auto-Calculation Engine
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 2 weeks

**Description**:
Create calculation engine that auto-populates fields based on formulas.

**Example**: X index + street width = final dimension (auto-populate when 2 of 3 entered)

**Acceptance Criteria**:
- [ ] Auto-calculate when dependencies filled
- [ ] Support for basic operators (+, -, *, /)
- [ ] Support for functions (min, max, round, etc.)
- [ ] Manual override capability
- [ ] Warn if manual entry doesn't match calculation
- [ ] Real-time calculation as user types
- [ ] 100% test coverage

**Components**:
- `CalculationEngine.ts`
- `FormulaParser.ts`

**TDD Approach**:
- Test seam: Calculation engine public interface
- Vertical slices:
  1. Simple addition (A + B = C)
  2. Complex formula (A + B * C = D)
  3. Auto-populate when dependencies filled
  4. Manual override
  5. Validation warning

---

### Issue #18: Dicing Sheet Implementation
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 1 week

**Description**:
Implement dicing service type sheet with street width validation and auto-calculation.

**Acceptance Criteria**:
- [ ] All dicing fields (from mapping session)
- [ ] Street width validation (min 45 microns)
- [ ] X index + street width + final dimension auto-calc
- [ ] Unit conversion support
- [ ] 100% test coverage

**Dependencies**: Issue #2 (Unit Conversion), Issue #17 (Auto-Calculation)

---

### Issue #19: Assembly Sheet Implementation
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 1 week

**Description**:
Implement assembly service type sheet with package supplier branch logic.

**Acceptance Criteria**:
- [ ] All assembly fields (from mapping session)
- [ ] Package supplier selection (QP vs Customer)
- [ ] Conditional fields based on supplier
- [ ] Nested conditional logic
- [ ] Unit conversion support
- [ ] 100% test coverage

**Dependencies**: Issue #2 (Unit Conversion), Issue #3 (Service Selection)

---

### Issue #20: Back Grinding Sheet Implementation
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:high, tdd
**Estimate**: 1 week

**Description**:
Implement back grinding service type sheet.

**Acceptance Criteria**:
- [ ] All back grinding fields (from mapping session)
- [ ] Final die thickness field
- [ ] Cross-sheet validation with assembly
- [ ] Unit conversion support
- [ ] 100% test coverage

**Dependencies**: Issue #2 (Unit Conversion), Issue #16 (Cross-Sheet Validation)

---

### Issue #21: OCPP/OMPP Sheet Implementation
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:medium, tdd
**Estimate**: 1 week

**Description**:
Implement OCPP/OMPP service type sheet.

**Acceptance Criteria**:
- [ ] All OCPP/OMPP fields (from mapping session)
- [ ] Unit conversion support
- [ ] 100% test coverage

**Dependencies**: Issue #2 (Unit Conversion)

---

### Issue #22: SharePoint Integration
**Milestone**: Phase 1: Core Form Infrastructure
**Labels**: enhancement, priority:medium, integration
**Estimate**: 1 week

**Description**:
Send form submissions to SharePoint for Phase 1 delivery.

**Acceptance Criteria**:
- [ ] Connect to SharePoint API
- [ ] Upload submission as PDF
- [ ] Upload attachments
- [ ] Organize by customer/account
- [ ] Error handling and retry logic
- [ ] Audit logging

---

### Issue #23: QP Team Editing Capability
**Milestone**: Phase 3: Advanced Features
**Labels**: enhancement, priority:low, permissions
**Estimate**: 2 weeks

**Description**:
Allow QP team to edit customer submissions with audit trail.

**Acceptance Criteria**:
- [ ] QP team can view all submissions
- [ ] QP team can edit submissions
- [ ] Audit log of all edits (who, when, what changed)
- [ ] Customer notification of edits (optional)
- [ ] Edit reason field (required)
- [ ] Version history of submissions

---

## Summary

**Total Issues**: 23

**Phase 1 (Milestone 6)**: 9 issues, ~12 weeks
- Issue #1: Multi-Step Form Framework (2 weeks)
- Issue #2: Universal Unit Conversion System (1 week)
- Issue #3: Service Type Selection (1 week)
- Issue #16: Cross-Sheet Validation Engine (3 weeks)
- Issue #17: Auto-Calculation Engine (2 weeks)
- Issue #18: Dicing Sheet (1 week)
- Issue #19: Assembly Sheet (1 week)
- Issue #20: Back Grinding Sheet (1 week)
- Issue #22: SharePoint Integration (1 week)

**Phase 2 (Milestone 7)**: 7 issues, ~9 weeks
- Issue #4: Form Schema Renderer (2 weeks)
- Issue #5: Form Schema Database & API (1 week)
- Issue #6: Form Editor UI - Form Management (1 week)
- Issue #7: Form Editor UI - Field Management (2 weeks)
- Issue #8: Form Editor UI - Live Preview (1 week)
- Issue #9: Form Templates (3 days)
- Issue #10: Documentation & Training (1 week)

**Phase 3 (Milestone 8)**: 7 issues, ~12 weeks
- Issue #11: Drag-and-Drop Reordering (1 week)
- Issue #12: Cross-Sheet Validation Editor (2 weeks)
- Issue #13: Auto-Calculation Formula Editor (2 weeks)
- Issue #14: Custom Field Types (3 weeks)
- Issue #15: Form Analytics (2 weeks)
- Issue #21: OCPP/OMPP Sheet (1 week)
- Issue #23: QP Team Editing (2 weeks)

**Total Estimated Time**: ~33 weeks
