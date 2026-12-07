// Wraps a public API route handler: the request must pass requireApiKey
// first, and any thrown error becomes the 500 envelope. This is the thin
// I/O layer: it makes the service-role client and the clock the handler
// and the guard are given.

import type { APIContext, APIRoute } from 'astro';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createServerClient } from '@/lib/db/supabase';
import { requireApiKey, type ApiCaller } from '@/lib/apiKeys/requireApiKey';
import { supabaseApiKeyStore } from '@/lib/apiKeys/supabaseApiKeyStore';
import { internalError } from './responses';

export type ApiHandler = (context: APIContext, db: SupabaseClient, caller: ApiCaller) => Promise<Response>;

export function withApiKey(handler: ApiHandler): APIRoute {
  return async (context) => {
    try {
      const db = createServerClient();
      const caller = await requireApiKey(context.request, { store: supabaseApiKeyStore(db), now: () => new Date() });
      if (caller instanceof Response) return caller;
      return await handler(context, db, caller);
    } catch (error) {
      return internalError(error);
    }
  };
}
