import { defineConfig, devices } from '@playwright/test';

// The QA checklist suite (tests/e2e/qa) needs the local Supabase stack with
// the seeded QA accounts and build sheet modules. Its projects only exist
// when PW_QA=1 (set by `bun run test:e2e:qa`), and the default projects
// ignore that folder, so `bun run test:e2e` stays fast and separate. CI runs
// `test:e2e` and `test:e2e:qa` as distinct steps on push to main and
// workflow_dispatch (see .github/workflows/ci.yml).
//
// The suite runs in client sign-in mode `password`. 22-email-links switches
// the shared setting to `email_link`, so it is its own project that starts
// only after `qa` has finished. Run it alone with
// `PW_QA=1 bunx playwright test --project=qa-email-link --no-deps`
// (after a qa-setup run has saved the sessions).
//
// PW_QA=browsers (`bun run test:e2e:qa:browsers`) runs the core customer specs
// again in Firefox, WebKit and on two phones (#172). It is a separate run with
// one worker because those specs share client1's single build sheet draft: side
// by side with each other, or with `qa`, they would clear it under one another.
const QA = process.env.PW_QA === '1';
const QA_BROWSERS = process.env.PW_QA === 'browsers';

const EMAIL_LINK_SPEC = /22-email-links\.spec\.ts$/;

// The build sheet from first answer to submit, and the submission history with
// its PDF. Admin, audit, role, form builder and email link specs stay in
// Desktop Chrome: they check server behaviour that no browser changes.
const CROSS_BROWSER_SPECS = [/13-build-sheet-flow\.spec\.ts$/, /19-submission-history\.spec\.ts$/];

const qaUse = { ...devices['Desktop Chrome'], trace: 'retain-on-failure' as const };

const qaSetup = {
  name: 'qa-setup',
  testDir: './tests/e2e/qa',
  testMatch: /qa\.setup\.ts$/,
  testIgnore: [],
};

// A jump between sections scrolls smoothly, and WebKit can land a click while the
// page still moves, so it misses its button. Reduced motion jumps at once. The
// `qa` project keeps the animation.
const STILL_PAGE = { contextOptions: { reducedMotion: 'reduce' as const } };

const qaBrowserProjects = [
  qaSetup,
  ...[
    { name: 'qa-firefox', device: devices['Desktop Firefox'] },
    { name: 'qa-webkit', device: devices['Desktop Safari'] },
    { name: 'qa-mobile-chrome', device: devices['Pixel 5'] },
    { name: 'qa-mobile-safari', device: devices['iPhone 12'] },
  ].map(({ name, device }) => ({
    name,
    testDir: './tests/e2e/qa',
    testMatch: CROSS_BROWSER_SPECS,
    testIgnore: [],
    dependencies: ['qa-setup'],
    fullyParallel: false,
    timeout: 90_000,
    expect: { timeout: 15_000 },
    use: { ...device, ...STILL_PAGE, trace: 'retain-on-failure' as const },
  })),
];

const qaProjects = [
  qaSetup,
  {
    name: 'qa',
    testDir: './tests/e2e/qa',
    testMatch: /.*\.spec\.ts$/,
    testIgnore: [EMAIL_LINK_SPEC],
    dependencies: ['qa-setup'],
    // Files run in parallel; tests inside a file run in order in one worker.
    fullyParallel: false,
    timeout: 90_000,
    expect: { timeout: 15_000 },
    use: qaUse,
  },
  {
    name: 'qa-email-link',
    testDir: './tests/e2e/qa',
    testMatch: EMAIL_LINK_SPEC,
    testIgnore: [],
    dependencies: ['qa'],
    fullyParallel: false,
    timeout: 120_000,
    expect: { timeout: 15_000 },
    use: qaUse,
  },
];

// A full QA pass takes about 15 minutes. Past this the suite stops and reports,
// so a stuck run never uses up the CI job before the report and the build.
const QA_LIMIT_MS = 25 * 60_000;
const QA_BROWSERS_LIMIT_MS = 15 * 60_000;

const ciTimeLimit = () => (QA ? QA_LIMIT_MS : QA_BROWSERS ? QA_BROWSERS_LIMIT_MS : undefined);

const localWorkers = () => (QA ? 4 : QA_BROWSERS ? 1 : undefined);

export default defineConfig({
  testDir: './tests/e2e',
  testIgnore: ['**/qa/**'],
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  globalTimeout: process.env.CI ? ciTimeLimit() : undefined,
  workers: process.env.CI ? 1 : localWorkers(),
  reporter: QA || QA_BROWSERS ? [['list'], ['html', { open: 'never' }]] : 'html',

  use: {
    baseURL: 'http://localhost:4321',
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },

  projects: QA ? qaProjects : QA_BROWSERS ? qaBrowserProjects : [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    {
      name: 'firefox',
      use: { ...devices['Desktop Firefox'] },
    },
    {
      name: 'webkit',
      use: { ...devices['Desktop Safari'] },
    },
    // Mobile viewports
    {
      name: 'Mobile Chrome',
      use: { ...devices['Pixel 5'] },
    },
    {
      name: 'Mobile Safari',
      use: { ...devices['iPhone 12'] },
    },
  ],

  webServer: {
    command: 'bun run dev',
    url: 'http://localhost:4321',
    env: { PW_E2E: '1' },
    reuseExistingServer: !process.env.CI,
  },
});
