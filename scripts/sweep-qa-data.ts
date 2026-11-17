// Deletes what earlier QA runs left behind: throwaway users, run-tagged forms
// with their submissions and drafts, and orphaned uploads. The QA suite runs
// it first (tests/e2e/qa/qa.setup.ts), so an interrupted run is cleaned up by
// the next one. The rules for what counts as a leftover are in
// lib/qaSweep.ts.
//
// Run from anywhere: bun run scripts/sweep-qa-data.ts [--dry-run]
// Keys are read from the environment, falling back to the repo-root .env.
//
// Local only, like seed-qa-users.ts: it refuses a non-local SUPABASE_URL
// unless --allow-remote is passed (disposable staging only, never
// production). It assumes one QA run per stack at a time, which the suite
// already needs (seeding resets the shared QA accounts).
//
// What stays, by design: audit_log rows, and a submission with edit history
// (both append-only). A form holding such a submission is soft-deleted
// instead, so it drops out of every list.

import { assertLocalOrAllowed, hasFlag } from './lib/supabaseTarget.ts';
import { readEnvFile } from './lib/repoEnv.ts';
import { isSweptFormName, isSweptUserEmail, uploadsToSweep } from './lib/qaSweep.ts';

const BUCKET = 'build-sheets';
const PAGE = 1000;

interface Form { id: string; name: string; deleted_at: string | null }
interface User { id: string; email: string }
interface Summary { users: number; forms: number; softDeleted: number; submissions: number; uploads: number; warnings: string[] }

type Call = (path: string, init?: RequestInit) => Promise<any>;

function client(base: string, key: string): Call {
  const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' };
  return async (path, init = {}) => {
    const res = await fetch(`${base}${path}`, { ...init, headers: { ...headers, ...(init.headers ?? {}) } });
    const text = await res.text();
    if (!res.ok) throw new Error(`${init.method ?? 'GET'} ${path} -> ${res.status}: ${text}`);
    return text ? JSON.parse(text) : null;
  };
}

async function allUsers(call: Call): Promise<User[]> {
  const users: User[] = [];
  for (let page = 1; ; page++) {
    const body = await call(`/auth/v1/admin/users?page=${page}&per_page=${PAGE}`);
    users.push(...(body.users ?? []));
    if ((body.users ?? []).length < PAGE) return users;
  }
}

async function allUploadPaths(call: Call, prefix = ''): Promise<string[]> {
  const entries: { name: string; id: string | null }[] = await call(`/storage/v1/object/list/${BUCKET}`, {
    method: 'POST',
    body: JSON.stringify({ prefix, limit: PAGE, offset: 0 }),
  });
  const paths: string[] = [];
  for (const entry of entries) {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name;
    if (entry.id === null) paths.push(...(await allUploadPaths(call, path)));
    else paths.push(path);
  }
  return paths;
}

// Same rule as removeForms in tests/e2e/qa/support/cleanup.ts: delete what
// can be deleted, soft-delete a form whose submissions have edit history.
async function sweepForm(call: Call, form: Form, summary: Summary, dryRun: boolean): Promise<void> {
  const subs: { id: string }[] = await call(`/rest/v1/build_sheets?form_schema_id=eq.${form.id}&select=id`);
  const ids = subs.map(s => s.id);
  const versioned = new Set<string>(ids.length === 0 ? [] : (await call(
    `/rest/v1/submission_versions?submission_id=in.(${ids.join(',')})&select=submission_id`,
  )).map((v: { submission_id: string }) => v.submission_id));
  const deletable = ids.filter(id => !versioned.has(id));
  summary.submissions += deletable.length;
  if (dryRun) {
    if (versioned.size === 0) summary.forms++; else if (!form.deleted_at) summary.softDeleted++;
    return;
  }

  await call(`/rest/v1/form_drafts?form_id=eq.${form.id}`, { method: 'DELETE' });
  if (deletable.length > 0) {
    await call(`/rest/v1/build_sheets?id=in.(${deletable.join(',')})`, { method: 'DELETE' });
  }
  if (versioned.size === 0) {
    await call(`/rest/v1/form_schemas?id=eq.${form.id}`, { method: 'DELETE' });
    summary.forms++;
  } else if (!form.deleted_at) {
    await call(`/rest/v1/form_schemas?id=eq.${form.id}`, {
      method: 'PATCH', body: JSON.stringify({ deleted_at: new Date().toISOString() }),
    });
    summary.softDeleted++;
  }
}

// Deleting the auth user cascades to the profile, drafts and submissions.
// It fails when the user still authored a form or a version entry; that is
// reported, not fatal, so a QA run is never blocked by its own cleanup.
async function sweepUsers(call: Call, users: User[], summary: Summary, dryRun: boolean): Promise<void> {
  for (const user of users) {
    try {
      if (!dryRun) await call(`/auth/v1/admin/users/${user.id}`, { method: 'DELETE' });
      summary.users++;
    } catch (error) {
      summary.warnings.push(`user ${user.email}: ${(error as Error).message}`);
    }
  }
}

async function sweepForms(call: Call, forms: Form[], summary: Summary, dryRun: boolean): Promise<void> {
  for (const form of forms) {
    try {
      await sweepForm(call, form, summary, dryRun);
    } catch (error) {
      summary.warnings.push(`form "${form.name}": ${(error as Error).message}`);
    }
  }
}

async function sweepUploads(call: Call, sweptUserIds: Set<string>, summary: Summary, dryRun: boolean): Promise<void> {
  const formIds = new Set<string>((await call('/rest/v1/form_schemas?select=id')).map((f: { id: string }) => f.id));
  const doomed = uploadsToSweep(await allUploadPaths(call), formIds, sweptUserIds);
  summary.uploads = doomed.length;
  if (dryRun || doomed.length === 0) return;
  await call(`/storage/v1/object/${BUCKET}`, { method: 'DELETE', body: JSON.stringify({ prefixes: doomed }) });
}

export async function sweepQaData(call: Call, dryRun: boolean): Promise<Summary> {
  const summary: Summary = { users: 0, forms: 0, softDeleted: 0, submissions: 0, uploads: 0, warnings: [] };

  const forms: Form[] = (await call('/rest/v1/form_schemas?select=id,name,deleted_at')).filter((f: Form) => isSweptFormName(f.name));
  await sweepForms(call, forms, summary, dryRun);

  const users = (await allUsers(call)).filter(u => isSweptUserEmail(u.email ?? ''));
  await sweepUsers(call, users, summary, dryRun);

  // After forms and users, so their uploads count as orphaned.
  await sweepUploads(call, new Set(users.map(u => u.id)), summary, dryRun);
  return summary;
}

if (import.meta.main) {
  const fileEnv = readEnvFile();
  const base = process.env.SUPABASE_URL ?? 'http://localhost:8000';
  const key = process.env.SERVICE_ROLE_KEY ?? fileEnv.SERVICE_ROLE_KEY;
  if (!key) throw new Error('SERVICE_ROLE_KEY missing: set it in the environment or the repo-root .env');
  const argv = process.argv.slice(2);
  assertLocalOrAllowed('sweep-qa-data', base, argv);

  const dryRun = hasFlag(argv, 'dry-run');
  const s = await sweepQaData(client(base, key), dryRun);
  const verb = dryRun ? 'Would remove' : 'Removed';
  console.log(
    `${verb} ${s.users} QA users, ${s.forms} forms (${s.softDeleted} more soft-deleted, kept for their edit history), ` +
      `${s.submissions} submissions and ${s.uploads} uploads left by earlier QA runs.`,
  );
  for (const warning of s.warnings) console.warn(`  could not sweep ${warning}`);
}
