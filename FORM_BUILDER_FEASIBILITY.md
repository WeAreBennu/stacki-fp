# Form Builder Feature - Feasibility Analysis

**Date**: September 15, 2026
**Status**: Feasibility Analysis
**Approach**: TDD with vertical slicing

---

## Executive Summary

**Feasibility**: ✅ **HIGHLY FEASIBLE** with the right scope constraints

**Recommendation**: Build a **minimal schema-driven form builder** that stores form definitions as JSON and renders them dynamically. This is significantly simpler than a full visual drag-and-drop editor while still giving QP full control.

**Estimated Effort**: 
- **Minimal MVP**: 4-6 weeks
- **Full-featured**: 12-16 weeks
- **Recommendation**: Start with minimal MVP, iterate based on feedback

**Key Insight**: We don't need to build a form builder from scratch. We can use a **schema-based approach** where forms are defined as JSON, and we build a simple UI to edit that JSON.

---

## Problem Statement

### What QP Needs
1. **Create new forms** without developer intervention
2. **Edit existing forms** (field labels, validation, help text, etc.)
3. **Delete forms** that are no longer needed
4. **Group fields** into sections with conditional visibility
5. **Set conditional logic** (show/hide based on previous answers)

### Current Constraints
- 5 service types (back grinding, dicing, 3 assembly types, OCPP/OMPP)
- Complex cross-sheet validation
- Auto-calculation formulas
- Unit standardization (number + dropdown)
- Must maintain 100% test coverage
- Must maintain WCAG 2.1 AA compliance

---

## Feasibility Analysis

### ✅ What's Feasible (Minimal MVP)

#### 1. Schema-Driven Forms
**Concept**: Forms are defined as JSON schemas, rendered dynamically
**Feasibility**: ✅ **HIGH** - This is a well-established pattern
**Example**:
```json
{
  "formId": "dicing-sheet",
  "title": "Dicing Sheet",
  "sections": [
    {
      "id": "basic-info",
      "title": "Basic Information",
      "fields": [
        {
          "id": "street-width",
          "type": "number",
          "label": "Street Width",
          "unit": "microns",
          "validation": {
            "min": 45,
            "errorMessage": "Street width must be at least 45 microns"
          }
        }
      ]
    }
  ]
}
```

**Advantages**:
- Forms stored in database as JSON
- Easy to version and audit
- Can be edited via simple UI
- Renders using existing form components

**Effort**: 2-3 weeks

#### 2. Simple Form Editor UI
**Concept**: CRUD interface for editing form schemas
**Feasibility**: ✅ **HIGH** - Standard CRUD operations
**Features**:
- List all forms
- Create new form (from template or blank)
- Edit form metadata (title, description)
- Add/remove/reorder fields
- Edit field properties (label, type, validation)
- Preview form as users see it

**Effort**: 2-3 weeks

#### 3. Field Grouping with Conditional Visibility
**Concept**: Sections/groups that show/hide based on conditions
**Feasibility**: ✅ **HIGH** - Already planned for conditional logic
**Example**:
```json
{
  "id": "package-details",
  "title": "Package Details",
  "condition": {
    "field": "package-supplier",
    "operator": "equals",
    "value": "qp"
  },
  "fields": [...]
}
```

**Effort**: 1-2 weeks (already needed for forms)

#### 4. Basic Validation Rules
**Concept**: Common validation patterns (required, min, max, regex)
**Feasibility**: ✅ **HIGH** - Standard validation
**Supported**:
- Required fields
- Min/max values
- String length
- Regex patterns
- Custom error messages

**Effort**: 1 week (already needed for forms)

### ⚠️ What's Challenging (Full-Featured)

#### 5. Visual Drag-and-Drop Editor
**Concept**: Drag fields to reorder, drag from palette to add
**Feasibility**: ⚠️ **MEDIUM** - Requires complex UI library
**Libraries**: React DnD, dnd-kit, react-beautiful-dnd
**Effort**: 3-4 weeks
**Recommendation**: **Defer to Phase 2** - Use simple up/down buttons for MVP

#### 6. Cross-Sheet Validation in Editor
**Concept**: Define validation rules that reference other forms
**Feasibility**: ⚠️ **MEDIUM** - Complex UI for rule builder
**Example**: "Die thickness (dicing) ≤ package height (assembly)"
**Effort**: 2-3 weeks
**Recommendation**: **Defer to Phase 2** - Hardcode critical validations in MVP

#### 7. Auto-Calculation Formula Editor
**Concept**: Visual formula builder for calculations
**Feasibility**: ⚠️ **MEDIUM** - Requires expression parser
**Example**: "X index + street width = final dimension"
**Effort**: 2-3 weeks
**Recommendation**: **Defer to Phase 2** - Hardcode formulas in MVP

#### 8. Custom Field Types
**Concept**: QP can create entirely new field types
**Feasibility**: ⚠️ **LOW** - Very complex, requires code generation
**Effort**: 6-8 weeks
**Recommendation**: **Not recommended** - Provide rich set of built-in types instead

### ❌ What's Not Feasible (Out of Scope)

#### 9. Visual Styling Editor
**Concept**: Change colors, fonts, layouts per form
**Feasibility**: ❌ **LOW** - Breaks design system consistency
**Recommendation**: **Not recommended** - Use consistent design system

#### 10. Custom JavaScript Logic
**Concept**: QP writes custom code for validation/calculations
**Feasibility**: ❌ **LOW** - Security risk, requires sandboxing
**Recommendation**: **Not recommended** - Use declarative rules instead

---

## Recommended Approach: Minimal Schema-Driven Form Builder

### Core Concept

**Forms are JSON schemas** stored in the database. A simple CRUD UI lets QP edit these schemas. The frontend renders forms dynamically from the schema.

### Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Form Builder UI                          │
│  (QP Team Only - Internal Access)                           │
│                                                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐     │
│  │ List Forms   │  │ Edit Form    │  │ Preview Form │     │
│  │              │  │              │  │              │     │
│  │ - Dicing     │  │ - Add Field  │  │ - Live       │     │
│  │ - Assembly   │  │ - Edit Field │  │   Preview    │     │
│  │ - Grinding   │  │ - Reorder    │  │ - Test       │     │
│  └──────────────┘  └──────────────┘  └──────────────┘     │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    Saves to Database
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                  Form Schema (JSON)                          │
│                                                              │
│  {                                                           │
│    "formId": "dicing-sheet",                                │
│    "title": "Dicing Sheet",                                 │
│    "sections": [                                            │
│      {                                                       │
│        "id": "basic-info",                                  │
│        "fields": [                                          │
│          {                                                   │
│            "id": "street-width",                            │
│            "type": "number",                                │
│            "label": "Street Width",                         │
│            "validation": { "min": 45 }                      │
│          }                                                   │
│        ]                                                     │
│      }                                                       │
│    ]                                                         │
│  }                                                           │
└─────────────────────────────────────────────────────────────┘
                            ↓
                    Read by Frontend
                            ↓
┌─────────────────────────────────────────────────────────────┐
│                 Dynamic Form Renderer                        │
│  (Customer-Facing)                                          │
│                                                              │
│  Reads schema → Renders form using existing components      │
│  - FormField, FormInput, FormSelect, etc.                   │
│  - Applies validation rules from schema                     │
│  - Shows/hides sections based on conditions                 │
└─────────────────────────────────────────────────────────────┘
```

### Data Model

#### Form Schema Table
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

-- Version history for auditing
CREATE TABLE form_schema_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  form_schema_id UUID REFERENCES form_schemas(id),
  version INTEGER NOT NULL,
  schema JSONB NOT NULL,
  changed_by UUID REFERENCES auth.users(id),
  changed_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### Form Schema JSON Structure
```typescript
interface FormSchema {
  formId: string;
  title: string;
  description?: string;
  sections: FormSection[];
  metadata?: {
    category?: string;
    tags?: string[];
  };
}

interface FormSection {
  id: string;
  title: string;
  description?: string;
  condition?: Condition;
  fields: FormField[];
}

interface FormField {
  id: string;
  type: FieldType;
  label: string;
  helpText?: string;
  placeholder?: string;
  required?: boolean;
  validation?: ValidationRule;
  defaultValue?: any;
  options?: FieldOption[]; // For select, radio, checkbox
  calculation?: Calculation; // For auto-calculated fields
  unit?: UnitConfig; // For number fields with units
}

type FieldType = 
  | 'text' 
  | 'number' 
  | 'email' 
  | 'select' 
  | 'radio' 
  | 'checkbox' 
  | 'textarea' 
  | 'file'
  | 'date';

interface Condition {
  field: string; // Field ID to check
  operator: 'equals' | 'notEquals' | 'greaterThan' | 'lessThan' | 'contains';
  value: any;
  logic?: 'and' | 'or'; // For multiple conditions
  conditions?: Condition[]; // Nested conditions
}

interface ValidationRule {
  required?: boolean;
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
  pattern?: string; // Regex pattern
  custom?: string; // Reference to custom validation function
  errorMessage?: string;
}

interface Calculation {
  formula: string; // e.g., "field1 + field2"
  dependencies: string[]; // Field IDs this calculation depends on
}

interface UnitConfig {
  defaultUnit: 'microns' | 'mils';
  allowedUnits: ('microns' | 'mils')[];
}
```

### MVP Feature Set

#### Phase 1: Minimal Form Builder (4-6 weeks)

**Week 1-2: Schema Renderer**
- ✅ Dynamic form renderer that reads JSON schema
- ✅ Renders using existing form components
- ✅ Basic validation from schema
- ✅ Section grouping
- ✅ Conditional visibility (show/hide sections)

**Week 3-4: Form Editor UI**
- ✅ List all forms
- ✅ Create new form (from template)
- ✅ Edit form metadata (title, description)
- ✅ Add/remove/reorder fields (up/down buttons, no drag-drop)
- ✅ Edit field properties (label, type, validation)
- ✅ Live preview

**Week 5-6: Testing & Polish**
- ✅ 100% test coverage on renderer and editor
- ✅ Accessibility testing
- ✅ QP team training
- ✅ Documentation

**Deferred to Phase 2**:
- Drag-and-drop reordering
- Cross-sheet validation editor
- Auto-calculation formula editor
- Custom field types

---

## TDD Implementation Plan

### Test Seams (Confirmed Before Writing Tests)

1. **Form Schema Renderer** - Public interface: `renderFormFromSchema(schema)`
2. **Form Editor CRUD** - Public interface: REST API endpoints
3. **Conditional Visibility** - Public interface: `evaluateCondition(condition, formData)`
4. **Validation Engine** - Public interface: `validateField(field, value, schema)`
5. **Schema Versioning** - Public interface: `saveSchemaVersion(formId, schema)`

### Vertical Slices (One Test → One Implementation)

#### Slice 1: Render Simple Text Field from Schema
**Test**: Given schema with text field, renders FormInput component
**Implementation**: Schema parser + field renderer
**Acceptance**: Text field appears with correct label and placeholder

#### Slice 2: Render Number Field with Validation
**Test**: Given schema with number field (min: 45), shows error when value < 45
**Implementation**: Validation rule parser + error display
**Acceptance**: Error message appears for invalid values

#### Slice 3: Render Section with Multiple Fields
**Test**: Given schema with section, renders all fields in section
**Implementation**: Section renderer + field iteration
**Acceptance**: All fields appear under section heading

#### Slice 4: Conditional Section Visibility
**Test**: Given section with condition, shows/hides based on field value
**Implementation**: Condition evaluator + reactive visibility
**Acceptance**: Section appears only when condition is true

#### Slice 5: Create New Form via API
**Test**: POST /api/forms creates new form schema
**Implementation**: API endpoint + database insert
**Acceptance**: Form schema saved to database

#### Slice 6: Edit Form Field via API
**Test**: PATCH /api/forms/:id/fields/:fieldId updates field
**Implementation**: API endpoint + schema update
**Acceptance**: Field properties updated in database

#### Slice 7: Reorder Fields via API
**Test**: PATCH /api/forms/:id/fields/reorder updates field order
**Implementation**: API endpoint + array reordering
**Acceptance**: Fields appear in new order

#### Slice 8: Preview Form in Editor
**Test**: Editor preview shows live form as customers see it
**Implementation**: Preview component + schema renderer
**Acceptance**: Preview updates in real-time as schema changes

#### Slice 9: Version History
**Test**: Saving form creates version history entry
**Implementation**: Version table insert on update
**Acceptance**: Previous versions retrievable

#### Slice 10: Rollback to Previous Version
**Test**: Can restore form to previous version
**Implementation**: Version restore endpoint
**Acceptance**: Form schema reverted to selected version

### Test Examples

#### Test 1: Render Text Field from Schema
```typescript
// tests/unit/forms/SchemaRenderer.test.tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { SchemaRenderer } from '@/components/forms/SchemaRenderer';

describe('SchemaRenderer', () => {
  it('should render text field from schema', () => {
    const schema = {
      formId: 'test-form',
      title: 'Test Form',
      sections: [{
        id: 'section-1',
        title: 'Section 1',
        fields: [{
          id: 'name',
          type: 'text',
          label: 'Name',
          placeholder: 'Enter your name'
        }]
      }]
    };

    render(<SchemaRenderer schema={schema} />);

    expect(screen.getByLabelText('Name')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('Enter your name')).toBeInTheDocument();
  });
});
```

#### Test 2: Conditional Section Visibility
```typescript
// tests/unit/forms/ConditionalVisibility.test.tsx
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SchemaRenderer } from '@/components/forms/SchemaRenderer';

describe('Conditional Visibility', () => {
  it('should show section when condition is met', async () => {
    const user = userEvent.setup();
    const schema = {
      formId: 'test-form',
      title: 'Test Form',
      sections: [
        {
          id: 'section-1',
          title: 'Package Supplier',
          fields: [{
            id: 'supplier',
            type: 'select',
            label: 'Who supplies the package?',
            options: [
              { value: 'qp', label: 'QP' },
              { value: 'customer', label: 'Customer' }
            ]
          }]
        },
        {
          id: 'section-2',
          title: 'QP Package Details',
          condition: {
            field: 'supplier',
            operator: 'equals',
            value: 'qp'
          },
          fields: [{
            id: 'downbonds',
            type: 'text',
            label: 'Downbonds'
          }]
        }
      ]
    };

    render(<SchemaRenderer schema={schema} />);

    // Section 2 should not be visible initially
    expect(screen.queryByText('QP Package Details')).not.toBeInTheDocument();

    // Select "QP" option
    const select = screen.getByLabelText('Who supplies the package?');
    await user.selectOptions(select, 'qp');

    // Section 2 should now be visible
    expect(screen.getByText('QP Package Details')).toBeInTheDocument();
    expect(screen.getByLabelText('Downbonds')).toBeInTheDocument();
  });
});
```

#### Test 3: Create Form via API
```typescript
// tests/unit/api/forms.test.ts
import { describe, it, expect } from 'vitest';
import { createForm } from '@/lib/api/forms';

describe('Form API', () => {
  it('should create new form schema', async () => {
    const schema = {
      formId: 'new-form',
      title: 'New Form',
      sections: []
    };

    const result = await createForm(schema);

    expect(result.success).toBe(true);
    expect(result.data.formId).toBe('new-form');
    expect(result.data.version).toBe(1);
  });

  it('should reject duplicate form IDs', async () => {
    const schema = {
      formId: 'existing-form',
      title: 'Existing Form',
      sections: []
    };

    // Create first form
    await createForm(schema);

    // Attempt to create duplicate
    const result = await createForm(schema);

    expect(result.success).toBe(false);
    expect(result.error).toContain('already exists');
  });
});
```

---

## Implementation Roadmap

### Phase 1: MVP (4-6 weeks)

#### Week 1: Schema Renderer Foundation
**Goal**: Render forms from JSON schema
**Tests**:
- Render text field
- Render number field
- Render select field
- Render section with multiple fields
- Apply validation rules

**Deliverables**:
- `SchemaRenderer.tsx` component
- `FieldRenderer.tsx` component
- `ValidationEngine.ts` utility
- 100% test coverage

#### Week 2: Conditional Visibility
**Goal**: Show/hide sections based on conditions
**Tests**:
- Simple condition (equals)
- Complex condition (and/or)
- Nested conditions
- Multiple conditions on same section

**Deliverables**:
- `ConditionEvaluator.ts` utility
- Reactive visibility in renderer
- 100% test coverage

#### Week 3: Form Editor UI - CRUD
**Goal**: Create, read, update, delete forms
**Tests**:
- List all forms
- Create new form
- Update form metadata
- Delete form
- Version history

**Deliverables**:
- `FormList.tsx` component
- `FormEditor.tsx` component
- API endpoints (`/api/forms`)
- Database schema
- 100% test coverage

#### Week 4: Form Editor UI - Field Management
**Goal**: Add, edit, remove, reorder fields
**Tests**:
- Add field to section
- Edit field properties
- Remove field
- Reorder fields (up/down)
- Validate field configuration

**Deliverables**:
- `FieldEditor.tsx` component
- `FieldList.tsx` component
- API endpoints for field operations
- 100% test coverage

#### Week 5: Preview & Testing
**Goal**: Live preview and comprehensive testing
**Tests**:
- Preview updates in real-time
- Preview matches customer view
- E2E test: Create form → Preview → Submit
- Accessibility tests

**Deliverables**:
- `FormPreview.tsx` component
- E2E test suite
- Accessibility audit
- 100% test coverage

#### Week 6: Polish & Documentation
**Goal**: Production-ready and documented
**Deliverables**:
- User documentation for QP team
- Training materials
- Video walkthrough
- Migration guide for existing forms
- Performance optimization

### Phase 2: Enhanced Features (6-8 weeks) - OPTIONAL

#### Drag-and-Drop Reordering
- Visual field reordering
- Section reordering
- Drag from palette to add fields

#### Cross-Sheet Validation Editor
- Visual rule builder
- Reference fields from other forms
- Test validation rules

#### Auto-Calculation Formula Editor
- Visual formula builder
- Field picker for dependencies
- Formula validation

#### Custom Field Types
- Define new field types
- Custom validation logic
- Reusable across forms

---

## Technical Considerations

### Performance
- **Schema caching**: Cache parsed schemas to avoid re-parsing
- **Lazy loading**: Load form schemas on-demand
- **Optimistic updates**: Update UI immediately, sync to server in background

### Security
- **RLS policies**: Only QP team can edit forms
- **Schema validation**: Validate schema structure before saving
- **XSS prevention**: Sanitize user-provided labels and help text
- **Audit logging**: Track who changed what and when

### Accessibility
- **WCAG 2.1 AA**: All editor UI must be accessible
- **Keyboard navigation**: Full keyboard support in editor
- **Screen reader**: Proper ARIA labels and announcements
- **Focus management**: Logical focus order

### Versioning
- **Immutable versions**: Never delete old versions
- **Rollback capability**: Restore to any previous version
- **Diff view**: Show changes between versions
- **Migration path**: Migrate existing forms to schema format

### Testing Strategy
- **Unit tests**: Every component and utility
- **Integration tests**: API endpoints and database operations
- **E2E tests**: Full user workflows
- **Accessibility tests**: Automated and manual
- **Performance tests**: Schema parsing and rendering speed

---

## Risks & Mitigation

### Risk 1: Complexity Creep
**Risk**: Feature requests expand scope beyond MVP
**Mitigation**: 
- Strict scope definition
- Phase 1 vs Phase 2 separation
- Regular scope reviews

### Risk 2: Schema Migration
**Risk**: Existing forms need to be converted to schema format
**Mitigation**:
- Build migration tool
- Test migration thoroughly
- Provide rollback capability

### Risk 3: Performance with Large Forms
**Risk**: Forms with 100+ fields may be slow
**Mitigation**:
- Lazy rendering (virtualization)
- Schema caching
- Performance testing

### Risk 4: User Adoption
**Risk**: QP team may find editor too complex
**Mitigation**:
- User testing with QP team
- Training and documentation
- Iterative improvements based on feedback

---

## Cost-Benefit Analysis

### Benefits
1. **QP Independence**: No developer needed for form changes
2. **Faster Iteration**: Changes take minutes, not weeks
3. **Consistency**: All forms use same components and validation
4. **Auditability**: Full version history and change tracking
5. **Flexibility**: Easy to add new forms or modify existing ones

### Costs
1. **Development Time**: 4-6 weeks for MVP
2. **Maintenance**: Ongoing support for editor
3. **Training**: QP team needs to learn editor
4. **Testing**: More complex testing requirements

### ROI Calculation
**Assumptions**:
- Developer time to modify form: 2-4 hours
- Form changes per month: 5-10
- Developer hourly rate: $100

**Current Cost**: 5 changes × 3 hours × $100 = $1,500/month
**Annual Cost**: $18,000

**Form Builder Cost**: 
- Development: 6 weeks × 40 hours × $100 = $24,000 (one-time)
- Maintenance: 4 hours/month × $100 = $400/month = $4,800/year

**Break-even**: 24,000 / (1,500 - 400) = 22 months

**Recommendation**: ✅ **Worth it** if QP expects to make frequent form changes

---

## Recommendation

### Build the Minimal MVP (Phase 1)

**Why**:
1. **Proven pattern**: Schema-driven forms are well-established
2. **Manageable scope**: 4-6 weeks is realistic
3. **High value**: QP gains independence for form changes
4. **Low risk**: Uses existing form components
5. **Extensible**: Can add Phase 2 features later

**Don't Build**:
1. Visual drag-and-drop (use up/down buttons instead)
2. Custom field types (provide rich set of built-in types)
3. Visual styling editor (use consistent design system)
4. Custom JavaScript logic (use declarative rules)

### Next Steps

1. **Confirm scope with client** - Present this analysis
2. **Get buy-in on MVP** - Ensure Phase 1 scope is acceptable
3. **Prototype schema renderer** - Prove feasibility (1 week)
4. **User testing** - Test editor UI with QP team
5. **Begin TDD implementation** - Follow vertical slicing approach

---

## Appendix: Example Form Schemas

### Example 1: Simple Dicing Sheet
```json
{
  "formId": "dicing-sheet",
  "title": "Dicing Sheet",
  "description": "Wafer dicing specifications",
  "sections": [
    {
      "id": "basic-info",
      "title": "Basic Information",
      "fields": [
        {
          "id": "street-width",
          "type": "number",
          "label": "Street Width",
          "helpText": "Minimum 45 microns due to machine limitations",
          "required": true,
          "unit": {
            "defaultUnit": "microns",
            "allowedUnits": ["microns", "mils"]
          },
          "validation": {
            "min": 45,
            "errorMessage": "Street width must be at least 45 microns"
          }
        },
        {
          "id": "x-index",
          "type": "number",
          "label": "X Index",
          "required": true,
          "unit": {
            "defaultUnit": "microns",
            "allowedUnits": ["microns", "mils"]
          }
        },
        {
          "id": "final-dimension",
          "type": "number",
          "label": "Final Dimension",
          "helpText": "Auto-calculated from X index and street width",
          "calculation": {
            "formula": "x-index + street-width",
            "dependencies": ["x-index", "street-width"]
          }
        }
      ]
    }
  ]
}
```

### Example 2: Assembly Sheet with Conditional Logic
```json
{
  "formId": "assembly-sheet",
  "title": "Assembly Sheet",
  "description": "Package assembly specifications",
  "sections": [
    {
      "id": "package-supplier",
      "title": "Package Supplier",
      "fields": [
        {
          "id": "supplier",
          "type": "select",
          "label": "Who supplies the package?",
          "required": true,
          "options": [
            { "value": "qp", "label": "QP Technologies" },
            { "value": "customer", "label": "Customer" }
          ]
        }
      ]
    },
    {
      "id": "qp-package-details",
      "title": "QP Package Details",
      "condition": {
        "field": "supplier",
        "operator": "equals",
        "value": "qp"
      },
      "fields": [
        {
          "id": "downbonds",
          "type": "text",
          "label": "Downbonds",
          "required": true
        },
        {
          "id": "die-attach-paddle-clearance",
          "type": "number",
          "label": "Die Attach Paddle Clearance",
          "unit": {
            "defaultUnit": "microns",
            "allowedUnits": ["microns", "mils"]
          }
        }
      ]
    },
    {
      "id": "customer-package-details",
      "title": "Customer Package Details",
      "condition": {
        "field": "supplier",
        "operator": "equals",
        "value": "customer"
      },
      "fields": [
        {
          "id": "pad-dimensions",
          "type": "text",
          "label": "Pad Dimensions",
          "required": true
        },
        {
          "id": "overall-height",
          "type": "number",
          "label": "Overall Package Height",
          "required": true,
          "unit": {
            "defaultUnit": "microns",
            "allowedUnits": ["microns", "mils"]
          }
        },
        {
          "id": "decapsulation-required",
          "type": "checkbox",
          "label": "Decapsulation Required"
        }
      ]
    }
  ]
}
```

---

## Conclusion

**Recommendation**: ✅ **Build the Minimal Schema-Driven Form Builder (Phase 1)**

**Timeline**: 4-6 weeks
**Effort**: Manageable with TDD approach
**Value**: High - QP gains independence for form changes
**Risk**: Low - Uses proven patterns and existing components

**Next Step**: Get client approval on MVP scope, then begin TDD implementation.
