// Static build of the build sheet QA preview (frontend/qa): the flow with no
// sign-in and no backend, for the client to click through. Output goes to
// dist-qa/ and can be served by any static host.
//
//   bun run build:qa     build dist-qa/
//   bun run dev:qa       serve it locally with hot reload
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

const here = (relative: string) => fileURLToPath(new URL(relative, import.meta.url));
const SUPABASE_MODULE = path.normalize(here('./src/lib/db/supabase.ts'));
const SUPABASE_STUB = here('./qa/supabaseStub.ts');

// Swaps the Supabase client module for a stub however it is imported
// ('@/lib/db/supabase' or './supabase'), so no backend client is bundled.
function withoutSupabase(): Plugin {
  return {
    name: 'qa-without-supabase',
    enforce: 'pre',
    async resolveId(source, importer, options) {
      if (!source.endsWith('supabase') || !importer) return null;
      const resolved = await this.resolve(source, importer, { ...options, skipSelf: true });
      if (resolved && path.normalize(resolved.id) === SUPABASE_MODULE) return SUPABASE_STUB;
      return null;
    },
  };
}

export default defineConfig({
  root: here('./qa'),
  publicDir: here('./public'),
  plugins: [withoutSupabase(), react()],
  resolve: { alias: { '@': here('./src') } },
  css: { postcss: here('.') },
  build: { outDir: here('./dist-qa'), emptyOutDir: true },
});
