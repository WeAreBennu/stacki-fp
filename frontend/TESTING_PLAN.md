# Testing Plan - Foundation Tests

## Overview
This document outlines the foundational unit tests that must be created before starting Issue #1. These tests establish patterns and ensure existing production infrastructure is properly tested.

**Note**: The prototype buildsheet (`BuildSheetForm.tsx`, `buildsheet-schema.ts`) is excluded from testing as it will be replaced with production forms.

---

## Priority 1: Critical Infrastructure Tests

### 1. Utility Functions
**File**: `tests/unit/utils/cn.test.ts`

**Status**: ✅ Example test exists, needs expansion

**Tests needed**:
```typescript
describe('cn utility', () => {
  it('should merge class names')
  it('should handle conditional classes')
  it('should override conflicting Tailwind classes')
  it('should handle undefined/null values')
  it('should handle empty strings')
  it('should handle arrays of classes')
})
```

**Why critical**: Used in every component for styling.

---

### 2. Database Client
**File**: `tests/unit/db/supabase.test.ts`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Supabase client', () => {
  describe('client initialization', () => {
    it('should throw error when SUPABASE_URL is missing')
    it('should throw error when SUPABASE_ANON_KEY is missing')
    it('should create client with auth config')
  })
  
  describe('createServerClient', () => {
    it('should throw error when SERVICE_ROLE_KEY is missing')
    it('should create server client without session persistence')
  })
})
```

**Why critical**: Database access is foundational to all features.

---

### 3. Form Field Component
**File**: `tests/unit/forms/FormField.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('FormField', () => {
  it('should render label')
  it('should show required asterisk when required=true')
  it('should not show required asterisk when required=false')
  it('should render children')
  it('should show help tooltip when helpText provided')
  it('should not show help tooltip when helpText is undefined')
  it('should show error message when error provided')
  it('should not show error message when error is undefined')
  it('should be keyboard accessible')
  it('should have proper ARIA labels')
})
```

**Why critical**: Base component for all form fields.

---

## Priority 2: Form Components (Create during Issue #1)

### 4. FormInput Component
**File**: `tests/unit/forms/FormInput.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('FormInput', () => {
  it('should render with label')
  it('should call onChange when value changes')
  it('should show error state')
  it('should support different input types (text, number, email)')
  it('should support min/max for number inputs')
  it('should be disabled when disabled=true')
  it('should have proper accessibility attributes')
})
```

---

### 5. FormSelect Component
**File**: `tests/unit/forms/FormSelect.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('FormSelect', () => {
  it('should render with label and options')
  it('should call onChange when selection changes')
  it('should show placeholder')
  it('should show error state')
  it('should support required validation')
  it('should be keyboard navigable')
  it('should have proper ARIA attributes')
})
```

---

### 6. FormCheckbox Component
**File**: `tests/unit/forms/FormCheckbox.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('FormCheckbox', () => {
  it('should render with label')
  it('should call onChange when toggled')
  it('should show checked state')
  it('should show error state')
  it('should be keyboard accessible (Space to toggle)')
  it('should have proper ARIA attributes')
})
```

---

### 7. FormRadioGroup Component
**File**: `tests/unit/forms/FormRadioGroup.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('FormRadioGroup', () => {
  it('should render all radio options')
  it('should call onChange when option selected')
  it('should show selected state')
  it('should show error state')
  it('should be keyboard navigable (Arrow keys)')
  it('should have proper ARIA attributes')
  it('should support required validation')
})
```

---

## Priority 3: UI Components (Create as needed)

### 8. Button Component
**File**: `tests/unit/ui/button.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Button', () => {
  it('should render with text')
  it('should call onClick when clicked')
  it('should support different variants (default, destructive, outline, etc)')
  it('should support different sizes')
  it('should be disabled when disabled=true')
  it('should have proper focus styles')
  it('should be keyboard accessible')
})
```

---

### 9. Input Component
**File**: `tests/unit/ui/input.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Input', () => {
  it('should render with value')
  it('should call onChange')
  it('should support different types')
  it('should be disabled when disabled=true')
  it('should have proper focus styles')
})
```

---

### 10. Checkbox Component
**File**: `tests/unit/ui/checkbox.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Checkbox', () => {
  it('should render checked/unchecked states')
  it('should call onCheckedChange')
  it('should support indeterminate state')
  it('should be keyboard accessible')
  it('should have proper ARIA attributes')
})
```

---

### 11. Tooltip Component
**File**: `tests/unit/ui/tooltip.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Tooltip', () => {
  it('should show tooltip on hover')
  it('should show tooltip on focus')
  it('should hide tooltip on blur')
  it('should be keyboard accessible')
  it('should have proper ARIA attributes')
})
```

---

### 12. Table Component
**File**: `tests/unit/ui/table.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Table', () => {
  it('should render headers')
  it('should render rows')
  it('should render cells')
  it('should support caption')
  it('should be accessible with proper table semantics')
})
```

---

### 13. Card Component
**File**: `tests/unit/ui/card.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Card', () => {
  it('should render header')
  it('should render title')
  it('should render description')
  it('should render content')
  it('should render footer')
  it('should apply custom className')
})
```

---

### 14. Alert Component
**File**: `tests/unit/ui/alert.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Alert', () => {
  it('should render with default variant')
  it('should render with destructive variant')
  it('should render title')
  it('should render description')
  it('should have role="alert"')
})
```

---

### 15. Separator Component
**File**: `tests/unit/ui/separator.test.tsx`

**Status**: ❌ Not created

**Tests needed**:
```typescript
describe('Separator', () => {
  it('should render horizontal separator by default')
  it('should render vertical separator when orientation="vertical"')
  it('should have role="separator" when decorative=false')
  it('should have role="none" when decorative=true')
  it('should have correct aria-orientation')
})
```

---

## Test Creation Order

### Phase 1: Before Issue #1 (Must Have)
1. ✅ Expand `tests/unit/utils/cn.test.ts`
2. ✅ Create `tests/unit/db/supabase.test.ts`
3. ✅ Create `tests/unit/forms/FormField.test.tsx`

### Phase 2: During Issue #1 (Form Framework)
4. ✅ Create `tests/unit/forms/FormInput.test.tsx`
5. ✅ Create `tests/unit/forms/FormSelect.test.tsx`
6. ✅ Create `tests/unit/forms/FormCheckbox.test.tsx`
7. ✅ Create `tests/unit/forms/FormRadioGroup.test.tsx`

### Phase 3: As Needed (UI Components)
8. ✅ Create UI component tests when used in production forms

---

## What NOT to Test

❌ **Prototype buildsheet** (`BuildSheetForm.tsx`, `buildsheet-schema.ts`) - Will be replaced  
❌ **Component showcase pages** - Demo/documentation only  
❌ **UI components we're not using** - Test when needed  
❌ **Astro wrapper components** - Simple pass-through wrappers  

---

## Coverage Requirements

- **Target**: 100% code coverage (enforced by CI/CD)
- **Mutation Score**: > 80% (enforced by Stryker)
- **Accessibility**: All components must pass axe-core tests
- **Approach**: TDD (Red-Green-Refactor)

---

## Next Steps

1. Create Phase 1 tests (cn, supabase, FormField)
2. Run tests and verify they pass
3. Start Issue #1 implementation
4. Create Phase 2 tests alongside form component development
5. Maintain 100% coverage throughout

---

## Notes

- All tests use Vitest + Testing Library
- Use `@testing-library/react` for component tests
- Use `@testing-library/user-event` for user interactions
- Mock Supabase client in tests
- Test accessibility with `@axe-core/react`
