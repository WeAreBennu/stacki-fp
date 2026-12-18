# Testing Infrastructure

## Overview

This project enforces 100% code coverage with comprehensive testing at all levels. All tests must pass before merging to main.

## Test Stack

- **Unit/Integration**: Vitest with React Testing Library
- **E2E**: Playwright (cross-browser)
- **Accessibility**: axe-core (in the Playwright suite), eslint-plugin-jsx-a11y
- **Coverage**: Vitest coverage (v8)
- **Security**: Gitleaks, bun audit

## Running Tests

### Unit Tests
```bash
# Run all unit tests
bun run test

# Run with UI
bun run test:ui

# Run with coverage (enforces 100%)
bun run test:coverage

# Run specific test file
bun run test -- tests/unit/utils/cn.test.ts

# Watch mode
bun run test --watch
```

### E2E Tests
```bash
# Run default E2E tests
bun run test:e2e

# Run with UI
bun run test:e2e:ui

# Run specific browser
bun run test:e2e --project=chromium

# Debug mode
bun run test:e2e --debug
```

### QA E2E Suite
The QA suite (`tests/e2e/qa`) covers end-to-end flows against the local Supabase stack: authentication, role boundaries, form builder, fill and submit, client isolation, admin screens, version history, audit log, build sheet flow, and email links.

```bash
# 1. Start the local Supabase stack from the repo root
docker compose up -d

# 2. Seed the QA accounts and build sheet modules (from the repo root)
bun run scripts/seed-qa-users.ts
bun run scripts/seed-build-sheet-modules.ts

# 3. Run the QA E2E suite (from frontend/)
bun run test:e2e:qa

# 4. Run the core customer specs in Firefox, WebKit and on two phones
bun run test:e2e:qa:browsers

# Just one of them
PW_QA=browsers bunx playwright test --project=qa-mobile-safari
```

Run steps 3 and 4 one after the other, never at the same time: both use client1's single build sheet draft.

#### Browser and device coverage

| Specs | Desktop Chrome | Firefox | Safari (WebKit) | Pixel 5 | iPhone 12 |
| --- | --- | --- | --- | --- | --- |
| Default E2E (`tests/e2e/*.spec.ts`) | `chromium` | `firefox` | `webkit` | `Mobile Chrome` | `Mobile Safari` |
| Build sheet from first answer to submit (`13-build-sheet-flow`) | `qa` | `qa-firefox` | `qa-webkit` | `qa-mobile-chrome` | `qa-mobile-safari` |
| Submission history, PDF in a new tab and its download fallback (`19-submission-history`) | `qa` | `qa-firefox` | `qa-webkit` | `qa-mobile-chrome` | `qa-mobile-safari` |
| All other QA specs | `qa`, `qa-email-link` | no | no | no | no |

The other QA specs check server rules, stored data and staff screens, which do not change with the browser, so running them five times would only add CI time. These are emulated phones: checks on real devices are part of UAT (#19).

### Accessibility Tests
```bash
# axe WCAG 2.1 AA scans run as part of the Playwright suite
bun run test:e2e
```

### Security Tests
```bash
# Scan for secrets
bun run security:scan

# Check dependencies
bun run security:deps
```

### Full Verification
```bash
# Run everything (CI pipeline)
bun run verify
```

## Coverage Requirements

**100% coverage is enforced on:**
- Lines
- Functions
- Branches
- Statements

Coverage excludes:
- `node_modules/`
- `tests/`
- Config files (`*.config.*`)
- Type definitions (`*.d.ts`)
- Build output (`dist/`, `.astro/`)

## Test Organization

```
tests/
├── unit/
│   ├── utils/           # Utility function tests
│   ├── db/              # Database client tests
│   ├── forms/           # Form component tests
│   └── ui/              # UI component tests
├── e2e/
│   ├── home.spec.ts     # Home page E2E
│   ├── auth.spec.ts     # Authentication flows
│   └── components.spec.ts # Component showcases
└── setup.ts             # Test environment setup
```

## Writing Tests

### Unit Test Example
```typescript
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import '@testing-library/jest-dom';
import MyComponent from '@/components/MyComponent';

describe('MyComponent', () => {
  it('should render correctly', () => {
    render(<MyComponent />);
    expect(screen.getByText('Hello')).toBeInTheDocument();
  });
});
```

### E2E Test Example
```typescript
import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

test('page should be accessible', async ({ page }) => {
  await page.goto('/');
  
  const accessibilityScanResults = await new AxeBuilder({ page })
    .withTags(['wcag2a', 'wcag2aa'])
    .analyze();
  
  expect(accessibilityScanResults.violations).toEqual([]);
});
```

## TDD Workflow

### Red-Green-Refactor
1. **Red**: Write failing test first
2. **Green**: Write minimal code to pass
3. **Refactor**: Improve code while keeping tests green

### Example
```bash
# 1. Write failing test
bun run test -- tests/unit/forms/FormInput.test.tsx

# 2. Implement feature
# Edit src/components/forms/FormInput.tsx

# 3. Verify test passes
bun run test -- tests/unit/forms/FormInput.test.tsx

# 4. Check coverage
bun run test:coverage
```

## Pre-commit Hooks

Husky runs these checks before every commit:
- Secret scanning (gitleaks)
- Type checking (astro check)
- Unit tests for changed files
- Linting

To bypass (use sparingly):
```bash
git commit --no-verify
```

## CI/CD Pipeline

GitHub Actions (`.github/workflows/ci.yml`) splits checks by trigger:

- **Every `pull_request` to `main`**:
  1. Start local Supabase (`db`, `kong`, `rest`, `auth`, `mailhog`, `storage`)
  2. Unit and integration tests with 100% coverage enforcement
  3. Dependency security audit (`bun audit`) and outdated dependency check
- **Every `push` to `main` and manual `workflow_dispatch`** (in addition to the above):
  1. Install Playwright browsers
  2. Run the default E2E and accessibility suite (`bun run test:e2e`) and upload `playwright-report`
  3. Seed the QA accounts and build sheet modules into the job's local Supabase using public local-dev demo keys
  4. Run the full QA E2E suite (`bun run test:e2e:qa`) and upload `playwright-report-qa`
  5. Production build verification (`bun run build`)

### Why the QA E2E suite runs on `push` to `main` (and `workflow_dispatch`) rather than on `pull_request`

The QA suite matches the existing CI policy for Playwright and build steps:
- Running Playwright browser installation and the full QA suite (~29 specs, including MailHog email-link verification and GoTrue's 60-second per-address email rate-limit waits) on every PR push would add 5 to 10+ minutes and significant runner minutes to every iterative commit.
- Every pull request is still gated by unit and database/RLS integration tests at 100% coverage plus dependency security audits.
- Running both E2E suites on `push` to `main` catches regressions immediately upon merge, and `workflow_dispatch` lets developers run the full E2E and QA E2E pipeline on any branch before merging when changing auth, form flows, or E2E specs.

### Mutation testing (removed 2026-12-17)

Stryker (`@stryker-mutator/core` and `@stryker-mutator/vitest-runner`) was removed on 2026-12-17. Its CI step had been commented out, so the packages sat unused while adding dependency overhead (including a `minimatch` range covered by the shared `bun audit` ignores, which remain for other dev and build tooling). The 100% Vitest coverage thresholds (lines, functions, branches, and statements) remain enforced in CI.

## Accessibility Testing

### Automated
- **axe-core**: WCAG 2.1 AA compliance
- **eslint-plugin-jsx-a11y**: Linting

### Manual Checklist
- [ ] Keyboard navigation (Tab, Enter, Escape, Arrows)
- [ ] Screen reader compatibility (NVDA, JAWS, VoiceOver)
- [ ] Focus indicators visible
- [ ] Color contrast meets WCAG AA (4.5:1 text, 3:1 UI)
- [ ] Touch targets minimum 44x44px
- [ ] Form labels properly associated
- [ ] Error messages announced to screen readers

## Security Testing

### Automated
- **Gitleaks**: Secret scanning in pre-commit and CI
- **bun audit**: Dependency vulnerability scanning
- **GitHub Dependabot**: Automated security updates

### Manual Checklist
- [ ] No secrets in code or config
- [ ] Environment variables for sensitive data
- [ ] RLS policies tested
- [ ] Auth token validation
- [ ] Input sanitization
- [ ] SQL injection prevention

## Troubleshooting

### Tests fail with "Missing environment variable"
```bash
# Set required env vars
export PUBLIC_SUPABASE_URL=https://test.supabase.co
export PUBLIC_SUPABASE_ANON_KEY=test-key
export SUPABASE_SERVICE_ROLE_KEY=test-service-key
```

### E2E tests timeout
```bash
# Increase timeout in playwright.config.ts
timeout: 60000
```

### Coverage below 100%
```bash
# Find uncovered lines
bun run test:coverage
# Open coverage/index.html in browser
```

### Accessibility violations
```bash
# Open the Playwright HTML report: failing axe scans list each violation
bunx playwright show-report
```

## Best Practices

### Test Naming
- Use descriptive test names: `should render error message when validation fails`
- Group related tests with `describe` blocks
- Use `it` for individual test cases

### Test Independence
- Each test should be independent
- Use `beforeEach` for setup, `afterEach` for cleanup
- Don't rely on test execution order

### Test Coverage
- Test happy paths and edge cases
- Test error states and fallbacks
- Test accessibility and keyboard navigation
- Test loading and empty states

### Performance
- Keep unit tests fast (< 100ms each)
- Mock external dependencies
- Use `vi.mock()` for slow imports
- Parallelize E2E tests when possible

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Playwright Documentation](https://playwright.dev/)
- [Testing Library](https://testing-library.com/)
- [axe-core Rules](https://github.com/dequelabs/axe-core/blob/develop/doc/rule-descriptions.md)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)
