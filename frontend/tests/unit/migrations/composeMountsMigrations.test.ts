// Local Supabase and CI apply migrations only through the per-file mounts in
// docker-compose.yml. A migration left unmounted is never run before it
// reaches a hosted project, so a syntax error in it goes unnoticed until
// `supabase db push` (20261130120000 shipped with one).
import { readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const root = resolve(import.meta.dirname, '../../../..');
const compose = readFileSync(resolve(root, 'docker-compose.yml'), 'utf8');
const migrations = readdirSync(resolve(root, 'supabase/migrations')).filter((name) => name.endsWith('.sql'));

const mountFor = (name: string) =>
  `./supabase/migrations/${name}:/docker-entrypoint-initdb.d/migrations/${name}`;

describe('docker-compose migration mounts', () => {
  it('finds the migrations', () => {
    expect(migrations.length).toBeGreaterThan(0);
  });

  it('mounts every migration so local Supabase and CI run it', () => {
    expect(migrations.filter((name) => !compose.includes(mountFor(name)))).toEqual([]);
  });
});
