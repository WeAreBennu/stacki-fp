// Setup project for the QA suite: sweeps leftovers of earlier runs, makes
// sure the seeded accounts exist in their seeded state, then saves one
// storageState per account so specs start logged in. States live in
// tests/e2e/qa/.auth/ (gitignored).

import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { test as setup } from '@playwright/test';
import { ACCOUNT_KEYS } from './support/accounts';
import { saveState } from './support/auth';
import { setClientSignInMode } from './support/mode';

const script = (name: string) => resolve(process.cwd(), '..', 'scripts', name);

setup('seed QA accounts and save a session per account', async () => {
  // Removes what an interrupted earlier run left behind (its afterAll never
  // ran): throwaway users, run-tagged forms and their submissions, uploads.
  execFileSync('bun', ['run', script('sweep-qa-data.ts')], { stdio: 'inherit' });
  execFileSync('bun', ['run', script('seed-qa-users.ts')], { stdio: 'inherit' });
  // The suite runs in password mode (the MVP default). Repairs a run of
  // 22-email-links that was interrupted before it restored the mode.
  await setClientSignInMode('password');

  for (const key of ACCOUNT_KEYS) {
    await saveState(key);
  }
});
