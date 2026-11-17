// Reads the repo-root .env (local Docker stack keys) for the seed scripts.
// Real environment variables always win over the file.

import { existsSync, readFileSync } from 'node:fs';

export function readEnvFile(): Record<string, string> {
  const file = new URL('../../.env', import.meta.url);
  if (!existsSync(file)) return {};
  return Object.fromEntries(
    readFileSync(file, 'utf8').split(/\r?\n/).filter(l => /^[A-Z_]+=/.test(l))
      .map(l => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1).replace(/^["']|["']$/g, '')]),
  );
}
