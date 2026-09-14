# Client Q&A Session - Preparation Guide

## Critical Questions to Ask

### 1. Build Sheet Types & Structure

**PRIORITY: HIGH - Affects pricing and architecture**

**Questions:**
- Are the 4 build sheet types (Air Cavity, Solid State, Hybrid, Custom) fundamentally different workflows, or variations of the same fields?
- Can you walk me through a typical Air Cavity build sheet? What fields are required?
- What fields are unique to each type vs. shared across all types?
- Are there fields that appear in some types but not others?

**Why This Matters:**
- Determines if we build 1 conditional form or 4 separate forms
- Affects the $5k pricing for additional forms
- Impacts development timeline

**Follow-up:**
- Can you provide examples of completed build sheets for each type?
- Are there any existing templates or PDFs we can reference?

---

### 2. Conditional Logic & Business Rules

**PRIORITY: HIGH - Core functionality**

**Questions:**
- What conditional logic exists? (e.g., "If wafer type = X, show material options Y")
- Are there field dependencies? (e.g., "Field B only appears if Field A = value")
- What combinations are invalid or unquotable?
- How do you currently detect incomplete or contradictory submissions?

**Why This Matters:**
- Determines validation complexity
- Affects form UX and user flow
- Impacts testing requirements

**Follow-up:**
- Can you provide examples of invalid/unquotable combinations?
- Should the system prevent invalid combinations or just warn users?

---

### 3. User Roles & Permissions

**PRIORITY: HIGH - Security and access control**

**Questions:**
- Who are the users? (Customers, internal staff, sales, engineering, etc.)
- What can customers do vs. internal staff?
- Can customers see each other's submissions? (Assuming no)
- Can internal staff see all submissions? (Assuming yes)
- Are there different internal roles? (Sales vs. Engineering vs. Admin)

**Why This Matters:**
- Determines Row Level Security (RLS) policies
- Affects UI/UX for different user types
- Impacts audit logging requirements

**Follow-up:**
- Do customers need to collaborate with each other? (Multi-user companies)
- Should there be approval workflows for internal staff?

---

### 4. File Attachments & Storage

**PRIORITY: MEDIUM - Feature scope**

**Questions:**
- What types of files will customers upload? (PDFs, CAD files, images, etc.)
- What's the typical file size? Max file size?
- How many files per submission on average?
- Do files need to be versioned if a submission is edited?
- Should files be included in the PDF export?

**Why This Matters:**
- Determines storage requirements and costs
- Affects file validation rules
- Impacts PDF generation complexity

**Follow-up:**
- Are there any file type restrictions for security reasons?
- Do files need to be scanned for viruses?

---

### 5. Email & Notifications

**PRIORITY: MEDIUM - User experience**

**Questions:**
- Who should receive email notifications when a submission is created?
- Should customers receive confirmation emails?
- Should there be different recipients based on build sheet type or other criteria?
- What information should be in the email? (Summary, full details, PDF attachment?)
- Are there any email templates or branding requirements?

**Why This Matters:**
- Determines email routing logic
- Affects email service costs
- Impacts notification complexity

**Follow-up:**
- Should there be notifications for draft saves?
- Should there be reminders for incomplete drafts?

---

### 6. PDF Generation & Formatting

**PRIORITY: MEDIUM - Deliverable format**

**Questions:**
- Can you provide an example of the desired PDF output?
- Should the PDF match an existing template or format?
- What branding elements are required? (Logo, colors, fonts)
- Should the PDF include all fields or only filled fields?
- Should there be different PDF formats for different build sheet types?

**Why This Matters:**
- Determines PDF generation complexity
- Affects design/styling requirements
- Impacts testing scope

**Follow-up:**
- Do PDFs need to be editable or locked?
- Should PDFs be digitally signed?

---

### 7. Data Retention & Compliance

**PRIORITY: MEDIUM - Legal and compliance**

**Questions:**
- How long should submissions be retained?
- Are there any ITAR or export control requirements?
- Do you need to restrict access by geography? (US-only data storage)
- What audit logging is required? (Who, when, what changed)
- Are there any industry-specific compliance requirements?

**Why This Matters:**
- Determines database region (US-only for ITAR)
- Affects audit logging scope
- Impacts security requirements

**Follow-up:**
- Do you need to export data for compliance reporting?
- Are there any data deletion requirements (GDPR, etc.)?

---

### 8. Integration Requirements (Phase 2)

**PRIORITY: LOW - Future planning**

**Questions:**
- You mentioned Interratio - what does that system do?
- What data needs to flow between the build sheet portal and Interratio?
- Are there other systems you plan to integrate with? (Salesforce, HubSpot, ERP)
- What's the priority order for integrations?

**Why This Matters:**
- Helps plan Phase 2 architecture
- Ensures Phase 1 doesn't create integration blockers
- Provides timeline expectations

**Follow-up:**
- Does Interratio have an API? Can you share documentation?
- What's the timeline for Phase 2 integrations?

---

### 9. Submission Workflow & Status

**PRIORITY: MEDIUM - Business process**

**Questions:**
- What happens after a customer submits a build sheet?
- What are the possible statuses? (Draft, Submitted, Quoted, Approved, etc.)
- Can customers edit submissions after submitting?
- Can internal staff edit customer submissions?
- How do you track the quote/approval process?

**Why This Matters:**
- Determines status workflow logic
- Affects UI for status tracking
- Impacts notification triggers

**Follow-up:**
- Should customers be notified when status changes?
- Should there be a comment/note system for internal staff?

---

### 10. Design & Branding

**PRIORITY: LOW - Visual design**

**Questions:**
- Do you have existing brand guidelines? (Colors, fonts, logo)
- Can you provide examples of your current website or marketing materials?
- Are there any specific UI/UX preferences or requirements?
- Should the portal match your existing website design?

**Why This Matters:**
- Determines theming/styling work
- Affects design timeline
- Sets visual expectations

**Follow-up:**
- Do you have a logo in vector format (SVG)?
- Are there any accessibility requirements beyond WCAG 2.1 AA?

---

## Technical Clarifications Needed

### Authentication
- **Magic link only** or also support password login?
- Should magic links expire? (Default: 1 hour)
- Should there be session timeout? (Default: 24 hours)
- Do customers need to create accounts or just use email?

### Draft Autosave
- How often should drafts autosave? (Recommendation: every 30 seconds)
- Should drafts be saved locally (browser) or server-side? (Recommendation: both)
- How long should drafts be retained? (Recommendation: 30 days)

### Submission History
- Should customers see all their past submissions?
- Should they be able to reuse/copy previous submissions?
- Should there be search/filter capabilities?

### Performance & Scale
- How many customers do you expect in Year 1?
- How many submissions per month?
- What's the expected peak usage? (Time of day, seasonal)

---

## Open Questions from Project Scope

### From AGENTS.md

1. **Design from scratch or existing mockups?**
   - Do you have wireframes or mockups?
   - Or should we design based on best practices?

2. **Magic link only or password option needed?**
   - Current plan: Magic link only
   - Confirm this is acceptable

3. **ITAR data residency requirements?**
   - Does this apply to your business?
   - If yes, need US-only Supabase region

4. **Routing rules documentation exists?**
   - How do you currently route submissions to the right person?
   - Is it based on build sheet type, customer, or other criteria?

5. **Cloudflare Pages vs WordPress hosting?**
   - Current plan: Cloudflare Pages
   - Confirm this is acceptable (no WordPress)

---

## What to Show/Demo

### Current Progress
- **Form Components**: Show the 6 fully-tested form components
  - FormField, FormInput, FormSelect, FormCheckbox, FormRadioGroup, FormFileUpload
  - Demonstrate accessibility features
  - Show test coverage (100%)

### Local Development Environment
- **Supabase Studio**: Show the database UI
- **MailHog**: Show email testing
- **Component Showcase**: Show the UI component library

### Architecture Diagram
- Explain the tech stack (Astro, React, Supabase, Cloudflare)
- Show how data flows (Form → Database → PDF → Email)
- Explain security (RLS, auth, encryption)

---

## Key Talking Points

### Why This Stack?
1. **Astro**: Fast, modern, great for forms
2. **Supabase**: PostgreSQL with built-in auth, storage, and real-time
3. **Cloudflare Pages**: Free hosting, global CDN, excellent performance
4. **shadcn/ui**: Accessible, customizable, professional design
5. **100% Test Coverage**: Every line of code is tested

### Security & Compliance
1. **Row Level Security**: Customers can only see their own data
2. **Magic Link Auth**: No passwords to leak or forget
3. **Audit Logging**: Track who changed what and when
4. **HTTPS Only**: All data encrypted in transit
5. **ITAR Ready**: Can use US-only database region if needed

### Scalability
1. **Serverless**: Scales automatically with traffic
2. **Global CDN**: Fast load times worldwide
3. **Database**: PostgreSQL scales to millions of rows
4. **Storage**: Unlimited file storage (pay per GB)

### Maintenance
1. **No Server Management**: Fully managed infrastructure
2. **Automatic Backups**: Daily database backups
3. **Monitoring**: Built-in error tracking and alerts
4. **Updates**: Easy to deploy updates without downtime

---

## Red Flags to Watch For

### Scope Creep Indicators
- "Can we also add..." (features not in Phase 1)
- "It would be nice if..." (nice-to-haves vs. must-haves)
- "Our old system did..." (legacy feature expectations)

### Technical Concerns
- Complex approval workflows (may need Phase 2)
- Real-time collaboration (may need Phase 2)
- Advanced reporting/analytics (may need Phase 2)
- Integration with legacy systems (may be difficult)

### Timeline Expectations
- "When can we launch?" (Set realistic expectations)
- "Can we add this quickly?" (Scope vs. timeline trade-offs)

---

## Recommended Approach

### Before the Meeting
1. Review this document
2. Prepare demo of current progress
3. Have architecture diagram ready
4. Review AGENTS.md for project rules

### During the Meeting
1. **Listen first** - Let them explain their needs
2. **Ask clarifying questions** - Use this document as a guide
3. **Take detailed notes** - Especially on business rules and conditional logic
4. **Show progress** - Demo the form components and local environment
5. **Set expectations** - Be clear about Phase 1 vs. Phase 2

### After the Meeting
1. **Document decisions** - Update AGENTS.md with answers
2. **Create ADRs** - For any architectural decisions made
3. **Update scope** - Adjust pricing if needed (4 forms vs. 1 form)
4. **Share timeline** - Provide updated estimate based on clarifications

---

## Success Criteria

### Good Outcome
- Clear understanding of the 4 build sheet types
- Documented business rules and conditional logic
- Agreement on Phase 1 scope
- Realistic timeline expectations
- Pricing confirmed (with or without $5k for extra forms)

### Great Outcome
- All of the above, plus:
- Example build sheets or templates provided
- Branding assets (logo, colors) provided
- Integration documentation for Interratio
- Commitment to Phase 2 timeline

---

## Next Steps After Q&A

1. **Update Documentation**
   - Update AGENTS.md with decisions
   - Create ADRs for architectural choices
   - Document business rules

2. **Adjust Scope/Pricing**
   - Confirm 1 form vs. 4 forms
   - Adjust pricing if needed
   - Update timeline estimate

3. **Start Development**
   - Begin Issue #1 (Multi-Step Form Framework)
   - Use TDD approach (Red-Green-Refactor)
   - Target 100% test coverage

4. **Schedule Follow-ups**
   - Weekly check-ins to show progress
   - Demo sessions for feedback
   - Timeline reviews

---

## Questions to Avoid

### Don't Ask
- "What do you want it to look like?" (Too open-ended)
- "How should this work?" (You're the expert)
- "Is this important?" (Everything is important to them)

### Instead Ask
- "Can you walk me through your current process?"
- "What problems are you trying to solve?"
- "What does success look like for this project?"

---

Good luck with the Q&A session! Focus on understanding their business process and pain points, not just collecting requirements.
