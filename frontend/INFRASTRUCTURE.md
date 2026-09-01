# QP Build Sheet Portal - Infrastructure Guide

## Project Setup

### Prerequisites
- Bun >= 1.2.0
- Node.js >= 22.12.0
- Git
- Supabase account

### Initial Setup

1. **Clone and install dependencies:**
```bash
git clone <repository-url>
cd frontend
bun install
```

2. **Configure environment variables:**
```bash
cp .env.example .env.local
# Edit .env.local with your Supabase credentials
```

3. **Set up Supabase:**
- Create a new Supabase project
- Run the migration: `src/lib/db/migrations/001_initial_schema.sql`
- Copy your project URL and anon key to `.env.local`

4. **Install git hooks:**
```bash
bun run prepare
```

## Development

### Running the development server:
```bash
bun run dev
```

### Running tests:
```bash
# Unit tests (watch mode)
bun run test

# Unit tests with UI
bun run test:ui

# Coverage report (must be 100%)
bun run test:coverage

# E2E tests
bun run test:e2e

# E2E tests with UI
bun run test:e2e:ui

# Accessibility tests
bun run test:a11y
```

### Code quality:
```bash
# Type checking
bun run check

# Linting
bun run lint

# Formatting
bun run format

# Security scanning
bun run security:scan
bun run security:deps
```

### Full verification (run before commit):
```bash
bun run verify
```

## Testing Strategy

### Test Coverage Requirements
- **100% code coverage** - enforced by CI/CD
- All tests must pass before merge
- No skipped or pending tests in main branch

### Test Types

#### 1. Unit Tests (`tests/unit/`)
- Test individual functions and components
- Mock external dependencies
- Fast execution
- Run on every file save

#### 2. Integration Tests (`tests/integration/`)
- Test component interactions
- Test database operations
- Test form validation flows
- Mock external services (email, PDF)

#### 3. E2E Tests (`tests/e2e/`)
- Test complete user journeys
- Test across multiple browsers
- Test mobile viewports
- Include accessibility checks

#### 4. Accessibility Tests
- Automated: axe-core, pa11y
- Manual: Screen reader testing
- Keyboard navigation
- Color contrast
- WCAG 2.1 Level AA compliance

### Writing Tests

#### Unit Test Example:
```typescript
import { describe, it, expect } from 'vitest';
import { myFunction } from '@/lib/utils/myFunction';

describe('myFunction', () => {
  it('should handle valid input', () => {
    expect(myFunction('valid')).toBe('expected');
  });

  it('should handle invalid input', () => {
    expect(() => myFunction('invalid')).toThrow();
  });
});
```

#### E2E Test Example:
```typescript
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('form submission', async ({ page }) => {
  await page.goto('/buildsheet');
  
  // Fill form
  await page.fill('[name="step1.quantity"]', '100');
  
  // Submit
  await page.click('button[type="submit"]');
  
  // Verify
  await expect(page).toHaveURL(/\/success/);
  
  // Accessibility check
  const results = await new AxeBuilder({ page }).analyze();
  expect(results.violations).toEqual([]);
});
```

## Database

### Schema Management

The database schema is defined in `src/lib/db/migrations/001_initial_schema.sql`.

Key features:
- Row Level Security (RLS) on all tables
- Audit logging for all changes
- Automatic updated_at timestamps
- UUID primary keys
- JSONB for flexible form data

### Running Migrations

1. Open Supabase SQL Editor
2. Copy contents of migration file
3. Execute SQL
4. Verify tables created successfully

### Generating TypeScript Types

After schema changes:
```bash
bunx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/lib/db/types.ts
```

## Security

### Secret Management

**Never commit secrets to git!**

- Use `.env.local` for local development (gitignored)
- Use Cloudflare Pages environment variables for production
- Pre-commit hook scans for secrets
- CI/CD blocks merges if secrets detected

### Row Level Security (RLS)

All database tables have RLS enabled:
- Users can only access their own data
- Enforced at database level
- Cannot be bypassed by client code
- Service role key bypasses RLS (server-side only)

### Authentication

- Supabase Auth with magic links (passwordless)
- JWT tokens for API authentication
- Session timeout and refresh
- No service keys exposed to client

## Git Workflow

### Pre-commit Checks (Automatic)
- Secret scanning (gitleaks)
- Type checking
- Lint staged files

### Pre-push Checks (Automatic)
- Full test suite
- E2E tests
- Build verification

### Commit Message Format
```
feat: Add build sheet form validation

- Implement Zod schemas for all steps
- Add error messages for required fields
- Test coverage: 100%
```

## CI/CD

### GitHub Actions (TBD)

Planned checks:
- Type checking
- Linting
- Unit tests (100% coverage)
- Integration tests
- E2E tests
- Accessibility tests
- Security scanning
- Build verification
- Deploy to Cloudflare Pages

### Deployment

**Production:**
- Cloudflare Pages
- Automatic deployments from `main` branch
- Preview deployments for PRs
- Environment variables configured in Cloudflare dashboard

**Rollback:**
- Cloudflare Pages supports instant rollback
- Keep previous deployments for 30 days

## Monitoring

### Health Checks
- Supabase connection
- Database query performance
- API response times
- Error rates

### Alerts
- Failed deployments
- High error rates
- Slow database queries
- Security incidents

## Troubleshooting

### Tests failing locally but passing in CI
- Check Node.js version matches
- Clear node_modules and reinstall
- Check environment variables

### Database connection errors
- Verify Supabase URL and keys in .env.local
- Check Supabase project status
- Verify RLS policies

### Build errors
- Run `bun run check` for type errors
- Check for missing dependencies
- Verify Astro configuration

### Pre-commit hook failing
- Run checks manually to see detailed errors
- Fix issues before committing
- Use `git commit --no-verify` only for false positives (document why)

## File Structure

```
frontend/
├── src/
│   ├── components/
│   │   ├── ui/              # shadcn components
│   │   ├── forms/           # Form field components
│   │   ├── islands/         # Astro Server Islands
│   │   └── molecules/       # Composite components
│   ├── layouts/
│   │   └── BaseLayout.astro
│   ├── pages/
│   │   ├── index.astro
│   │   ├── buildsheet.astro
│   │   └── components/      # Component showcases
│   ├── lib/
│   │   ├── db/              # Database client & types
│   │   ├── validation/      # Zod schemas
│   │   └── utils/           # Utilities
│   └── styles/
│       └── globals.css
├── tests/
│   ├── unit/
│   ├── integration/
│   └── e2e/
├── .env.example
├── .env.local              # gitignored
├── .husky/                 # Git hooks
├── playwright.config.ts
├── vitest.config.ts
└── package.json
```

## Resources

- [Astro Documentation](https://docs.astro.build)
- [shadcn/ui](https://ui.shadcn.com)
- [Supabase Documentation](https://supabase.com/docs)
- [Playwright Documentation](https://playwright.dev)
- [Vitest Documentation](https://vitest.dev)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
