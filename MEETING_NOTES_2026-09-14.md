# Build Sheet Q&A - Meeting Notes
**Date**: Monday, September 14, 2026
**Attendees**: Talmia, Rosie, Ashley, Dustie, Chase, Mike, Stilian

## Key Decisions

### 1. Build Sheet Consolidation (MAJOR CHANGE)
**Previous Scope**: 4 separate build sheets (Air Cavity, Solid State, Hybrid, Custom)
**New Scope**: 1 unified form with 5 service types
- Back grinding
- Dicing
- 3 assembly types
- OCPP/OMPP

**Mechanism**: Checkbox selection → only selected sheets appear
**Driver**: Cross-referencing between sheets (e.g., die thickness must match across sheets)

### 2. Conditional Logic Requirements

#### Dicing Sheet
- **Validation**: Street width < 45 microns → error (machine limitation)
- **Auto-calculation**: X index + street width + final dimension (populate 3rd when 2 entered)

#### Assembly Sheet
- **Branch logic**: Who supplies package?
  - **QP supplies**: Questions about downbonds, die attach paddle clearance, nested if/else
  - **Customer supplies**: Pad dimensions, overall height, decapsulation requirement
- **Cross-sheet validation**: Die thickness (dicing) ≤ overall package height (assembly)

#### Units Standardization
- **Replace**: Free-text unit entry
- **With**: Number + dropdown (microns or mils)
- **Reason**: Prevent mixed-unit errors

### 3. Platform Access

#### Customer Access
- Web platform organized by account/contact
- View historical build sheets per account
- Submit new build sheets

#### QP Team Access
- Internal access to review submissions
- Troubleshoot customer issues
- Edit capability for new services/capabilities

### 4. Phase 1 Output
- Data accessible in platform
- Email notifications
- SharePoint integration

### 5. Phase 2 Integration (December Target)
- **Options**: Salesforce OR Interatio (undecided)
- **Preference**: Leaning toward Salesforce
- **Decision**: Deferred until after platform is built
- **Possibility**: Platform may reduce integration need

### 6. Out of Scope
- Substrate design and development (no build sheet exists; pre-job-release)

## Timeline

### Immediate
- **This week**: Chase finalizes understanding of remaining sheets
- **Next Tuesday (Sept 22)**: Live mapping session
  - Attendees: Chase, Stilian, Jackie (logic lead)
  - Time: Afternoon (avoid Mon; avoid Tue/Thu/Fri 10-11am)
  - Wednesday as fallback

### Development
- **Post-mapping**: 2-week buffer for revisions
- **Mockups + Build**: End of October to mid-November
- **QA**: 1-2 weeks after build

## Action Items

### Talmia
- [ ] Send meeting recap and scope docs to Ashley and Rosie
- [ ] Send calendar options for mapping session (Target: Tue Sept 22 afternoon)

### Chase
- [ ] Prepare conditional logic notes for mapping session (few days needed)

### Stilian
- [ ] Attend mapping session with Chase and Jackie
- [ ] Update architecture for consolidated form approach
- [ ] Create issues for new requirements

## Questions for Mapping Session

### Cross-Sheet Validation
- What other cross-sheet validations exist beyond die thickness?
- How should errors be displayed when cross-sheet validation fails?
- Should validation happen in real-time or on submit?

### Checkbox Selection UX
- Can customers select multiple service types in one submission?
- Should selections be saved as draft?
- Can selections be changed after initial choice?

### Auto-Calculation Logic
- What happens if user manually overrides auto-calculated field?
- Should system warn if manual entry doesn't match calculation?
- Are there other auto-calculation scenarios?

### Historical Data
- How far back should historical build sheets go?
- Should old submissions be editable or read-only?
- Should customers be able to copy/reuse old submissions?

### QP Team Editing
- What can QP team edit on customer submissions?
- Should edits be tracked in audit log?
- Should customers be notified of QP edits?

## Technical Implications

### Architecture Changes
1. **Single form with conditional sections** (not 4 separate forms)
2. **Service type selection** at start (checkbox-based)
3. **Cross-sheet validation** engine needed
4. **Auto-calculation** engine for dependent fields
5. **Unit standardization** (number + dropdown pairs)

### Data Model Changes
1. **Service types**: Array of selected services
2. **Cross-references**: Store relationships between fields
3. **Calculations**: Store both inputs and calculated outputs
4. **Units**: Separate number and unit fields

### Validation Complexity
1. **Field-level**: Individual field constraints
2. **Sheet-level**: Within-sheet logic (e.g., package supplier branch)
3. **Cross-sheet**: Between-sheet validation (e.g., die thickness)
4. **Calculation**: Auto-populated field validation

## Risks & Concerns

### Scope Increase
- **Original**: 4 separate forms with basic conditional logic
- **New**: 1 unified form with 5 service types + complex cross-sheet validation
- **Impact**: More complex than originally scoped

### Timeline Pressure
- **Target**: End of October to mid-November
- **Current**: Mid-September
- **Available**: ~6-8 weeks for mockups + build
- **Concern**: Complex validation logic may take longer

### Unknown Complexity
- **Mapping session needed**: Full logic not yet documented
- **Chase still learning**: 1-2 sheets not fully understood
- **2-week buffer**: May not be enough if new requirements emerge

### Integration Uncertainty
- **Phase 2 undecided**: Salesforce vs. Interatio
- **Risk**: May need to support both
- **Mitigation**: Build with clean API boundaries

## Opportunities

### Simplified Pricing
- **1 unified form** = no extra charge for additional forms
- **Remove $5k**: Extra forms charge no longer applicable
- **Cleaner scope**: Easier to estimate and price

### Better UX
- **Cross-referencing**: Automatic validation prevents errors
- **Auto-calculation**: Reduces manual entry errors
- **Unit standardization**: Prevents mixed-unit mistakes

### Reduced Maintenance
- **Single form**: One codebase to maintain
- **Shared components**: Reusable across all service types
- **Consistent validation**: Same validation engine for all

## Next Meeting Prep

### For Mapping Session (Sept 22)
1. **Bring**: Laptop with local dev environment running
2. **Prepare**: Questions about conditional logic
3. **Document**: All business rules and validation requirements
4. **Clarify**: Cross-sheet validation scenarios
5. **Understand**: Auto-calculation formulas

### For Jackie (Logic Lead)
- Introduce to project and tech stack
- Explain TDD approach and testing requirements
- Review form component architecture
- Discuss validation strategy
