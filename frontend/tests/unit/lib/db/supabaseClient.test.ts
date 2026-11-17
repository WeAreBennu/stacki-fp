import { describe, it, expect, vi } from 'vitest';

const { createBrowserClient, createClient } = vi.hoisted(() => ({
  createBrowserClient: vi.fn(() => ({ kind: 'browser' })),
  createClient: vi.fn(() => ({ kind: 'service' })),
}));

vi.mock('@supabase/ssr', () => ({ createBrowserClient }));
vi.mock('@supabase/supabase-js', () => ({ createClient }));

import { supabase, createServerClient } from '@/lib/db/supabase';

describe('supabase clients', () => {
  it('keeps the browser session in cookies (via @supabase/ssr) so the server can read it', () => {
    expect(supabase).toEqual({ kind: 'browser' });
    expect(createBrowserClient).toHaveBeenCalledWith(
      import.meta.env.PUBLIC_SUPABASE_URL,
      import.meta.env.PUBLIC_SUPABASE_ANON_KEY,
      { auth: { autoRefreshToken: true, persistSession: true, detectSessionInUrl: false } }
    );
  });

  it('builds the service-role client without any session persistence', () => {
    expect(createServerClient()).toEqual({ kind: 'service' });
    expect(createClient).toHaveBeenCalledWith(
      import.meta.env.PUBLIC_SUPABASE_URL,
      import.meta.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { autoRefreshToken: false, persistSession: false } }
    );
  });
});
