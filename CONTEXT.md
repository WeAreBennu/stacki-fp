# QP Build Sheet Portal - Domain Context

## Business Domain

QP Technologies is a manufacturing company that produces precision components for customers. This portal enables customers to submit build sheet specifications for manufacturing orders.

### Core Concepts

**Build Sheet**: A structured specification document that defines exactly what parts to manufacture. Contains:
- Assembly configuration (air cavity, solid state, hybrid)
- Material specifications (wafer type, substrate, coatings)
- Assembly details (bonding method, lead frame, plating)
- Testing requirements (electrical, thermal, quality level)
- Shipping and delivery instructions

**Customer**: External company or individual who submits build sheets and receives manufactured parts.

**Draft**: Incomplete build sheet saved for later completion. Persists across sessions.

**Submission**: Completed build sheet sent to QP for manufacturing. Generates PDF and email notifications.

## System Architecture

### Technology Stack

- **Frontend**: Astro 7.2.10 with React 19 for interactive components
- **UI**: shadcn/ui (Radix primitives + Tailwind CSS)
- **Forms**: TanStack Form with Zod validation
- **Database**: Supabase (PostgreSQL with Row Level Security)
- **Auth**: Supabase Auth (magic link, passwordless)
- **Hosting**: Cloudflare Pages
- **Email**: Supabase SMTP
- **PDF**: Server-side rendering (TBD)

### Key Architectural Decisions

See `docs/adr/` for detailed architecture decision records.

## Ubiquitous Language

**Assembly Type**: The packaging configuration - air cavity (hermetic sealing), solid state (compact encapsulation), or hybrid (combination approach).

**Wafer Type**: Semiconductor material - Silicon (standard), GaN (high frequency), or SiC (high power/temperature).

**Conditional Logic**: Form fields that appear or disappear based on previous selections (e.g., GaN wafers require buffer layer configuration).

**Row Level Security (RLS)**: Database-level access control ensuring customers only see their own data.

**Magic Link**: Passwordless authentication via email link.

**Audit Log**: Immutable record of all data changes (who, when, what) for compliance.

## Integration Points

### External Dependencies

- **Supabase**: Authentication, database, real-time subscriptions
- **Cloudflare Pages**: Static hosting, edge functions, CDN
- **GitHub**: Source control, issue tracking, CI/CD
- **Email Service**: Via Supabase SMTP configuration

### Future Integrations (Phase 2)

- Salesforce CRM
- HubSpot CRM
- ERP system
- Advanced workflow automation

## Security & Compliance

### ITAR Considerations

Data residency requirements pending. May require:
- US-only Supabase region
- Additional access controls
- Enhanced audit logging

### Data Classification

- **Public**: Component showcase, design system
- **Authenticated**: Build sheet forms, submission history
- **Sensitive**: Customer data, manufacturing specifications
- **Audit**: All data modifications logged

## Critical Constraints

1. **Manufacturing Impact**: Incorrect form data leads to incorrect parts, wasted materials, and failed orders.
2. **100% Test Coverage**: Required due to manufacturing criticality.
3. **WCAG 2.1 Level AA**: Legal compliance and accessibility requirement.
4. **Zero Downtime**: Manufacturing operations cannot be blocked.
5. **Data Integrity**: RLS enforced, audit trail immutable.

## Current State

### Implemented

- Multi-step build sheet form (5 steps)
- Conditional field logic
- Form validation with Zod
- Component library with shadcn/ui
- Draft autosave (localStorage)
- Database schema with RLS
- Testing infrastructure

### In Progress

- Server-side form submission
- Supabase integration
- Authentication flow
- PDF generation
- Email notifications

### Pending

- Additional build sheet types
- Submission history
- Admin features
- Production deployment
