# Testing Infrastructure

## Overview

This project enforces 100% code coverage with comprehensive testing at all levels. All tests must pass before merging to main.

## Test Stack

- **Unit/Integration**: Vitest with React Testing Library
- **E2E**: Playwright (cross-browser)
- **Accessibility**: axe-core, pa11y, eslint-plugin-jsx-a11y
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
# Run all E2E tests
bun run test:e2e

# Run with UI
bun run test:e2e:ui

# Run specific browser
bun run test:e2e --project=chromium

# Debug mode
bun run test:e2e --debug
```

### Accessibility Tests
```bash
# Run pa11y accessibility tests
bun run test:a11y

# Run all accessibility checks
bun run a11y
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

GitHub Actions runs on every push/PR:
1. Type check
2. Unit tests with coverage
3. E2E tests (all browsers)
4. Accessibility tests
5. Security scans
6. Build verification

## Accessibility Testing

### Automated
- **axe-core**: WCAG 2.1 AA compliance
- **pa11y**: Additional accessibility checks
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
# Run pa11y with verbose output
bunx pa11y-ci --reporter cli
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
