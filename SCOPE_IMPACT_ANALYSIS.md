# Scope Impact Analysis - Sept 14, 2026 Meeting

## Executive Summary

**Bottom Line**: The scope has **increased in complexity** but **decreased in quantity**. We're building 1 unified form instead of 4 separate forms, but with significantly more complex validation logic.

**Pricing Impact**: **REMOVE the $5k charge** for additional forms. This is now 1 form, not 4.

**Timeline Impact**: **Complexity increased** - need to account for cross-sheet validation and auto-calculation engines.

---

## What Changed

### Before (Original Scope)
- 4 separate build sheet forms
- Basic conditional logic within each form
- Simple field validation
- Independent forms (no cross-referencing)

### After (New Scope)
- 1 unified build sheet form
- 5 service types (checkbox selection)
- Complex cross-sheet validation
- Auto-calculation engine
- Unit standardization system
- SharePoint integration
- QP team editing capability

---

## Complexity Analysis

### Increased Complexity

#### 1. Cross-Sheet Validation ⚠️ HIGH IMPACT
**What**: Fields on one sheet must validate against fields on another sheet
**Example**: Die thickness (dicing sheet) ≤ overall package height (assembly sheet)
**Impact**: 
- Need validation engine that can reference multiple sheets
- Real-time validation across sheets
- Error messaging for cross-sheet conflicts
- Testing complexity increases significantly

**Estimated Effort**: +2-3 weeks

#### 2. Auto-Calculation Engine ⚠️ MEDIUM IMPACT
**What**: When 2 of 3 fields are entered, auto-populate the 3rd
**Example**: X index + street width + final dimension
**Impact**:
- Need calculation engine with formulas
- Handle manual overrides
- Validate calculated vs. manual values
- Multiple calculation scenarios

**Estimated Effort**: +1-2 weeks

#### 3. Branch Logic ⚠️ MEDIUM IMPACT
**What**: Nested if/else logic based on user selections
**Example**: Package supplier (QP vs. Customer) determines entire question flow
**Impact**:
- Complex conditional rendering
- State management for nested conditions
- Testing all permutations
- UI/UX for showing/hiding sections

**Estimated Effort**: +1 week

#### 4. Unit Standardization ⚠️ LOW IMPACT
**What**: Replace free-text units with number + dropdown
**Example**: "100 microns" instead of "100 microns" (typed)
**Impact**:
- Prevent mixed-unit errors
- Validation for unit conversions
- Display formatting

**Estimated Effort**: +3-5 days

### Decreased Complexity

#### 1. Single Form vs. 4 Forms ✅ SAVES TIME
**What**: Building 1 form instead of 4 separate forms
**Impact**:
- Less duplication
- Shared validation logic
- Single schema
- Fewer tests (but more complex tests)

**Estimated Savings**: -2-3 weeks

#### 2. Shared Components ✅ ALREADY DONE
**What**: Form components already built and tested (100% coverage)
**Impact**:
- FormField, FormInput, FormSelect, etc. ready to use
- No need to build basic form infrastructure

**Estimated Savings**: Already accounted for

---

## Net Impact on Timeline

### Original Estimate (4 Separate Forms)
- Multi-step form framework: 2 weeks
- Form 1 (with full logic): 3 weeks
- Forms 2-4 (reusing components): 2 weeks each = 6 weeks
- Testing & QA: 2 weeks
- **Total**: ~13 weeks

### New Estimate (1 Unified Form)
- Multi-step form framework: 2 weeks
- Service selection mechanism: 1 week
- Cross-sheet validation engine: 3 weeks ⚠️
- Auto-calculation engine: 2 weeks ⚠️
- Branch logic implementation: 1 week
- Unit standardization: 1 week
- 5 service type sheets: 5 weeks (1 week each)
- Testing & QA: 3 weeks (more complex testing)
- **Total**: ~18 weeks

### Timeline Comparison
- **Original**: 13 weeks
- **New**: 18 weeks
- **Difference**: +5 weeks

### BUT: Client Timeline is Tighter
- **Client expectation**: End of October to mid-November (6-8 weeks)
- **Our estimate**: 18 weeks
- **Gap**: 10-12 weeks

---

## Risk Assessment

### HIGH RISK ⚠️

#### 1. Timeline Unrealistic
- **Client expects**: 6-8 weeks
- **We estimate**: 18 weeks
- **Mitigation**: 
  - Clarify scope at mapping session
  - Identify MVP vs. nice-to-have features
  - Propose phased delivery

#### 2. Unknown Complexity
- **Issue**: Chase still learning 1-2 sheets
- **Issue**: Full logic not yet documented
- **Issue**: Mapping session may reveal more requirements
- **Mitigation**:
  - 2-week buffer for revisions (may not be enough)
  - Document everything at mapping session
  - Get sign-off on scope before building

#### 3. Cross-Sheet Validation Complexity
- **Issue**: Never built this before
- **Issue**: Testing all permutations is complex
- **Issue**: Real-time validation across sheets is tricky
- **Mitigation**:
  - Prototype validation engine early
  - Use TDD to catch edge cases
  - Get client feedback on validation UX

### MEDIUM RISK ⚠️

#### 4. Integration Uncertainty (Phase 2)
- **Issue**: Salesforce vs. Interatio undecided
- **Issue**: May need to support both
- **Mitigation**:
  - Build with clean API boundaries
  - Make data export flexible
  - Don't over-optimize for one integration

#### 5. QP Team Editing Capability
- **Issue**: New requirement (not in original scope)
- **Issue**: Audit logging complexity
- **Issue**: Permission system needed
- **Mitigation**:
  - Use Supabase RLS for permissions
  - Audit log already planned
  - May defer to Phase 2 if timeline tight

### LOW RISK ✅

#### 6. SharePoint Integration
- **Issue**: New requirement
- **Mitigation**:
  - SharePoint has good APIs
  - Can be added as webhook/automation
  - Low complexity

---

## Pricing Impact

### Original Pricing
- Base build sheet form: $X
- Additional 3 forms: $5k
- **Total**: $X + $5k

### New Pricing
- Unified build sheet form: $X
- **Remove**: $5k for additional forms
- **Add**: Complexity premium for cross-sheet validation and auto-calculation
- **Recommendation**: Keep total the same, but justify with increased complexity

### Pricing Recommendation
- **Remove**: $5k "additional forms" line item
- **Add**: "Complex validation logic" line item at $5k
- **Net change**: $0 (same total, different justification)

**Rationale**: 
- We're not building 4 forms, so can't charge for "additional forms"
- BUT complexity has increased significantly (cross-sheet validation, auto-calc)
- Net effort is similar, just different distribution

---

## Action Items

### Before Mapping Session (Sept 22)

#### High Priority
1. **Prototype cross-sheet validation** - Prove we can do this
2. **Design validation engine architecture** - How will this work?
3. **Prepare questions for Chase** - Get all business rules documented
4. **Review calculation formulas** - Understand auto-calc requirements

#### Medium Priority
5. **Update project estimate** - Realistic timeline based on new scope
6. **Prepare scope clarification** - MVP vs. nice-to-have features
7. **Design service selection UX** - How do checkboxes work?

#### Low Priority
8. **Research SharePoint API** - How to integrate?
9. **Plan QP team access** - Permission model

### At Mapping Session (Sept 22)

#### Must Document
1. **All cross-sheet validations** - Complete list with examples
2. **All auto-calculation formulas** - Exact math
3. **All branch logic scenarios** - Decision trees
4. **All validation rules** - Field-level constraints
5. **Service type definitions** - What's in each service type?

#### Must Clarify
1. **Real-time vs. on-submit validation** - When do we validate?
2. **Error messaging strategy** - How to show cross-sheet errors?
3. **Manual override behavior** - Can users override auto-calc?
4. **Historical data handling** - How far back? Editable?
5. **QP team editing scope** - What can they edit?

#### Must Get Sign-Off On
1. **Timeline expectations** - 18 weeks vs. 6-8 weeks
2. **MVP scope** - What's Phase 1 vs. Phase 2?
3. **Pricing adjustment** - Remove $5k, add complexity premium

### After Mapping Session

#### Immediate (Week of Sept 22)
1. **Document all business rules** - Create comprehensive spec
2. **Update AGENTS.md** - Reflect new requirements
3. **Create GitHub issues** - Break down into tasks
4. **Update timeline estimate** - Based on documented scope

#### Short-term (Week of Sept 29)
5. **Build validation engine prototype** - Prove feasibility
6. **Design data model** - Support cross-sheet references
7. **Create mockups** - Show service selection UX
8. **Get client approval** - On mockups and timeline

#### Medium-term (Early October)
9. **Start Issue #1** - Multi-step form framework
10. **Build service selection** - Checkbox mechanism
11. **Build validation engine** - Cross-sheet validation
12. **Build auto-calc engine** - Formula evaluation

---

## Recommendations

### 1. Clarify Timeline Expectations ⚠️ CRITICAL
**Problem**: Client expects 6-8 weeks, we estimate 18 weeks
**Recommendation**: 
- At mapping session, present realistic timeline
- Propose phased delivery:
  - **Phase 1A** (8 weeks): Basic form with service selection
  - **Phase 1B** (6 weeks): Cross-sheet validation
  - **Phase 1C** (4 weeks): Auto-calculation and polish
- Get buy-in on phased approach

### 2. Define MVP Scope ⚠️ CRITICAL
**Problem**: Scope is large and complex
**Recommendation**:
- Identify must-have vs. nice-to-have features
- Example MVP:
  - ✅ Service selection (checkbox)
  - ✅ Basic field validation
  - ✅ Draft autosave
  - ✅ PDF export
  - ✅ Email notifications
  - ⏸️ Cross-sheet validation (Phase 1B)
  - ⏸️ Auto-calculation (Phase 1B)
  - ⏸️ QP team editing (Phase 2)
  - ⏸️ SharePoint integration (Phase 2)

### 3. Prototype Early ⚠️ HIGH PRIORITY
**Problem**: Cross-sheet validation is unproven
**Recommendation**:
- Build proof-of-concept before mapping session
- Show Chase and Jackie how it would work
- Get feedback on UX and validation approach
- Identify technical blockers early

### 4. Document Everything 📝
**Problem**: Requirements are still emerging
**Recommendation**:
- At mapping session, document EVERYTHING
- Record the session (with permission)
- Create comprehensive business rules document
- Get sign-off before building

### 5. Adjust Pricing Narrative 💰
**Problem**: Can't charge for "4 forms" when building 1 form
**Recommendation**:
- Remove "$5k for additional forms" line item
- Add "Complex validation logic" line item
- Keep total the same, justify with complexity
- Be transparent about scope change

---

## GitHub Issues to Create

### Issue #1: Multi-Step Form Framework (EXISTING)
**Status**: Already planned
**Priority**: High
**Estimate**: 2 weeks

### Issue #2: Service Type Selection Mechanism
**Description**: Checkbox-based service selection, only selected sheets appear
**Priority**: High
**Estimate**: 1 week
**Dependencies**: Issue #1

### Issue #3: Cross-Sheet Validation Engine
**Description**: Validate fields across different service type sheets
**Priority**: High
**Estimate**: 3 weeks
**Dependencies**: Issue #1, #2

### Issue #4: Auto-Calculation Engine
**Description**: Auto-populate 3rd field when 2 of 3 are entered
**Priority**: High
**Estimate**: 2 weeks
**Dependencies**: Issue #1

### Issue #5: Unit Standardization
**Description**: Number + dropdown for units (microns/mils)
**Priority**: Medium
**Estimate**: 1 week
**Dependencies**: Issue #1

### Issue #6: Branch Logic Implementation
**Description**: Nested if/else based on selections (e.g., package supplier)
**Priority**: High
**Estimate**: 1 week
**Dependencies**: Issue #1

### Issue #7: Dicing Sheet Implementation
**Description**: Dicing service type with street width validation and auto-calc
**Priority**: High
**Estimate**: 1 week
**Dependencies**: Issue #1, #3, #4

### Issue #8: Assembly Sheet Implementation
**Description**: Assembly service type with package supplier branch logic
**Priority**: High
**Estimate**: 1 week
**Dependencies**: Issue #1, #3, #6

### Issue #9: Back Grinding Sheet Implementation
**Description**: Back grinding service type
**Priority**: High
**Estimate**: 1 week
**Dependencies**: Issue #1, #3

### Issue #10: OCPP/OMPP Sheet Implementation
**Description**: OCPP/OMPP service type
**Priority**: Medium
**Estimate**: 1 week
**Dependencies**: Issue #1, #3

### Issue #11: SharePoint Integration
**Description**: Send submissions to SharePoint
**Priority**: Low (Phase 2?)
**Estimate**: 1 week
**Dependencies**: Issue #7, #8, #9, #10

### Issue #12: QP Team Editing Capability
**Description**: Internal access for QP team to edit submissions
**Priority**: Low (Phase 2?)
**Estimate**: 2 weeks
**Dependencies**: All form issues

---

## Questions for Client (Mapping Session)

### Cross-Sheet Validation
1. What other cross-sheet validations exist beyond die thickness?
2. Should validation happen in real-time or only on submit?
3. How should errors be displayed when cross-sheet validation fails?
4. Can users save drafts with cross-sheet validation errors?

### Auto-Calculation
5. What happens if user manually overrides auto-calculated field?
6. Should system warn if manual entry doesn't match calculation?
7. Are there other auto-calculation scenarios beyond X index formula?
8. Should calculations update in real-time as user types?

### Service Selection
9. Can customers select multiple service types in one submission?
10. Can selections be changed after initial choice?
11. Should selections be saved as draft?
12. What's the order of service types in the form?

### Branch Logic
13. What other branch logic exists beyond package supplier?
14. How deep can nesting go? (if/else within if/else)
15. Should branch logic be visible to user or hidden?

### Historical Data
16. How far back should historical build sheets go?
17. Should old submissions be editable or read-only?
18. Can customers copy/reuse old submissions?
19. Should historical data include old versions of edited submissions?

### QP Team Access
20. What can QP team edit on customer submissions?
21. Should edits be tracked in audit log?
22. Should customers be notified of QP edits?
23. Can QP team create submissions on behalf of customers?

### Timeline
24. Is end of October to mid-November a hard deadline?
25. Would phased delivery be acceptable?
26. What's the minimum viable product for launch?

---

## Success Criteria

### Mapping Session Success
- ✅ All business rules documented
- ✅ All validation scenarios identified
- ✅ All calculation formulas captured
- ✅ Timeline expectations aligned
- ✅ MVP scope agreed upon

### Project Success
- ✅ 1 unified form with 5 service types
- ✅ Cross-sheet validation working
- ✅ Auto-calculation working
- ✅ 100% test coverage maintained
- ✅ WCAG 2.1 AA compliance
- ✅ Client satisfied with timeline and scope
