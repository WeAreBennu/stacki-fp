// Stands in for src/lib/db/supabase.ts in the QA preview build (vite.qa.config.ts),
// so the preview bundle has no Supabase URL or key and cannot reach a backend.
// Anything that still tries to use it fails loudly instead of calling out.
function unavailable(): never {
  throw new Error('The QA preview has no backend');
}

const offline = new Proxy({}, { get: unavailable });

export const supabase = offline as never;
export const createClient = unavailable;
export const createServerClient = unavailable;
