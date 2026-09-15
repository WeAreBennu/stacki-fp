# GitHub Issues & Milestones Summary

**Created**: September 15, 2026
**Repository**: WeAreBennu/stacki-fp

---

## Milestones Created

### Milestone 6: Phase 1 - Core Form Infrastructure
**Due Date**: October 15, 2026
**Description**: Foundation for multi-step forms and form rendering
**Issues**: 9
**Estimated Duration**: ~12 weeks

### Milestone 7: Phase 2 - Form Builder MVP
**Due Date**: November 30, 2026
**Description**: Schema-driven form builder for QP team to create and edit forms
**Issues**: 7
**Estimated Duration**: ~9 weeks

### Milestone 8: Phase 3 - Advanced Features
**Due Date**: January 31, 2027
**Description**: Enhanced form builder features and optimizations
**Issues**: 7
**Estimated Duration**: ~12 weeks

---

## Issues Created (23 Total)

### Phase 1: Core Form Infrastructure (9 issues)

#### #23: Multi-Step Form Framework
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 2 weeks
- **Description**: Reusable multi-step form infrastructure with navigation, validation, and draft persistence

#### #24: Universal Unit Conversion System ⭐ NEW
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 1 week
- **Description**: Auto-convert between units (microns, mils, mm, inches) with real-time display of all conversions
- **Key Feature**: When user enters "100 microns", automatically shows "3.937 mils", "0.1 mm", "0.00394 inches"

#### #25: Service Type Selection Mechanism
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 1 week
- **Description**: Checkbox-based service selection (only selected services appear in form)

#### #26: Cross-Sheet Validation Engine
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 3 weeks
- **Description**: Validate fields across different service sheets (e.g., die thickness ≤ package height)

#### #27: Auto-Calculation Engine
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 2 weeks
- **Description**: Auto-populate fields based on formulas (e.g., X index + street width = final dimension)

#### #28: Dicing Sheet Implementation
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 1 week
- **Dependencies**: #24 (Unit Conversion), #27 (Auto-Calculation)

#### #29: Assembly Sheet Implementation
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 1 week
- **Dependencies**: #24 (Unit Conversion), #25 (Service Selection)

#### #30: Back Grinding Sheet Implementation
- **Priority**: High
- **Labels**: enhancement, tdd
- **Estimate**: 1 week
- **Dependencies**: #24 (Unit Conversion), #26 (Cross-Sheet Validation)

#### #31: SharePoint Integration
- **Priority**: Medium
- **Labels**: enhancement, integration
- **Estimate**: 1 week
- **Description**: Send submissions to SharePoint (Phase 1 delivery)

---

### Phase 2: Form Builder MVP (7 issues)

#### #32: Form Schema Renderer
- **Priority**: High
- **Labels**: enhancement, tdd, form-builder
- **Estimate**: 2 weeks
- **Description**: Dynamic form renderer that reads JSON schemas

#### #33: Form Schema Database & API
- **Priority**: High
- **Labels**: enhancement, backend, tdd
- **Estimate**: 1 week
- **Description**: Database schema and API endpoints for form schemas

#### #34: Form Editor UI - Form Management
- **Priority**: High
- **Labels**: enhancement, ui, tdd, form-builder
- **Estimate**: 1 week
- **Description**: List, create, edit, delete forms

#### #35: Form Editor UI - Field Management
- **Priority**: High
- **Labels**: enhancement, ui, tdd, form-builder
- **Estimate**: 2 weeks
- **Description**: Add, edit, remove, reorder fields (up/down buttons, no drag-drop in MVP)

#### #36: Form Editor UI - Live Preview
- **Priority**: Medium
- **Labels**: enhancement, ui, tdd, form-builder
- **Estimate**: 1 week
- **Description**: Real-time preview of form as customers see it

#### #37: Form Templates
- **Priority**: Medium
- **Labels**: enhancement, form-builder
- **Estimate**: 3 days
- **Description**: Pre-built templates for common forms

#### #38: Form Builder Documentation & Training
- **Priority**: Medium
- **Labels**: documentation, form-builder
- **Estimate**: 1 week
- **Description**: User guide, videos, reference docs for QP team

---

### Phase 3: Advanced Features (7 issues)

#### #39: Drag-and-Drop Field Reordering
- **Priority**: Low
- **Labels**: enhancement, ui, form-builder
- **Estimate**: 1 week
- **Description**: Visual drag-and-drop for reordering fields

#### #40: Cross-Sheet Validation Editor
- **Priority**: Medium
- **Labels**: enhancement, form-builder
- **Estimate**: 2 weeks
- **Description**: Visual editor for cross-sheet validation rules

#### #41: Auto-Calculation Formula Editor
- **Priority**: Medium
- **Labels**: enhancement, form-builder
- **Estimate**: 2 weeks
- **Description**: Visual formula builder

#### #42: Custom Field Types
- **Priority**: Low
- **Labels**: enhancement, form-builder
- **Estimate**: 3 weeks
- **Description**: Define custom field types with validation

#### #43: Form Analytics & Insights
- **Priority**: Low
- **Labels**: enhancement, analytics
- **Estimate**: 2 weeks
- **Description**: Dashboard showing form usage and completion rates

#### #44: OCPP/OMPP Sheet Implementation
- **Priority**: Medium
- **Labels**: enhancement, tdd
- **Estimate**: 1 week
- **Dependencies**: #24 (Unit Conversion)

#### #45: QP Team Editing Capability
- **Priority**: Low
- **Labels**: enhancement, permissions
- **Estimate**: 2 weeks
- **Description**: Allow QP team to edit customer submissions with audit trail

---

## Labels Created

- `priority:high` (red) - High priority issue
- `priority:medium` (yellow) - Medium priority issue
- `priority:low` (green) - Low priority issue
- `tdd` (blue) - Test-driven development required
- `form-builder` (purple) - Form builder feature
- `backend` (light purple) - Backend/API work
- `ui` (light blue) - User interface work
- `integration` (teal) - Third-party integration
- `analytics` (light yellow) - Analytics and insights
- `permissions` (light red) - Permissions and access control

---

## Timeline Overview

### Phase 1 (Oct 15, 2026)
**Duration**: ~12 weeks
**Focus**: Core form infrastructure
- Multi-step forms
- Unit conversion ⭐
- Service selection
- Cross-sheet validation
- Auto-calculation
- Service type sheets (dicing, assembly, back grinding)
- SharePoint integration

### Phase 2 (Nov 30, 2026)
**Duration**: ~9 weeks
**Focus**: Form builder MVP
- Schema renderer
- Database & API
- Form editor UI
- Live preview
- Templates
- Documentation

### Phase 3 (Jan 31, 2027)
**Duration**: ~12 weeks
**Focus**: Advanced features
- Drag-and-drop
- Visual validation editor
- Visual formula editor
- Custom field types
- Analytics
- OCPP/OMPP sheet
- QP team editing

---

## Key Features Highlighted

### ⭐ Universal Unit Conversion System (Issue #24)

This is a **critical new feature** that solves a major pain point:

**Problem**: Different customers use different units (microns, mils, mm, inches), leading to manual conversion errors.

**Solution**: When a user enters a value and selects a unit, the system automatically displays conversions to all other units.

**Example**:
```
Street Width: [100] [Microns ▼]

Conversions:
- 100 microns
- 3.937 mils
- 0.1 mm
- 0.00394 inches
```

**Benefits**:
- Eliminates manual conversion errors
- Improves customer experience
- Ensures data consistency
- Supports international customers

**Technical Approach**:
- Base unit: microns
- Conversion constants for all units
- Real-time calculation as user types
- Validation respects selected unit
- Store both value and unit in database

---

## Dependencies

### Critical Path (Phase 1)
1. Issue #23 (Multi-Step Form) - Foundation for all forms
2. Issue #24 (Unit Conversion) - Required by all service sheets
3. Issue #25 (Service Selection) - Required for unified form
4. Issues #26, #27 (Validation & Calculation) - Required for complex logic
5. Issues #28, #29, #30 (Service Sheets) - Actual form implementations
6. Issue #31 (SharePoint) - Phase 1 delivery requirement

### Form Builder Path (Phase 2)
1. Issue #32 (Schema Renderer) - Foundation for form builder
2. Issue #33 (Database & API) - Data layer
3. Issues #34, #35, #36 (Editor UI) - User interface
4. Issue #37 (Templates) - Speed up form creation
5. Issue #38 (Documentation) - QP team training

### Enhancement Path (Phase 3)
- All Phase 3 issues are optional enhancements
- Can be prioritized based on user feedback
- No hard dependencies between Phase 3 issues

---

## Next Steps

1. **Review issues with client** - Confirm priorities and scope
2. **Start Phase 1** - Begin with Issue #23 (Multi-Step Form Framework)
3. **Mapping session (Sept 22)** - Finalize service sheet requirements
4. **Update issue details** - Add field lists from mapping session
5. **Begin TDD implementation** - Red-Green-Refactor cycle

---

## View Issues

All issues are available at:
https://github.com/WeAreBennu/stacki-fp/issues

Filter by milestone:
- Phase 1: https://github.com/WeAreBennu/stacki-fp/milestone/6
- Phase 2: https://github.com/WeAreBennu/stacki-fp/milestone/7
- Phase 3: https://github.com/WeAreBennu/stacki-fp/milestone/8

Filter by label:
- High priority: https://github.com/WeAreBennu/stacki-fp/labels/priority%3Ahigh
- TDD: https://github.com/WeAreBennu/stacki-fp/labels/tdd
- Form builder: https://github.com/WeAreBennu/stacki-fp/labels/form-builder
