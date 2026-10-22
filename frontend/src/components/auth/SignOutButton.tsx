// Sign-out control in the app header. The header only renders it for a
// signed-in user (it knows from Astro.locals.user), so it needs no session
// check of its own.

import { useState } from 'react';
import { supabase } from '@/lib/db/supabase';
import { cn } from '@/lib/utils';

export function SignOutButton({ className }: { className?: string }) {
  const [signingOut, setSigningOut] = useState(false);

  const handleSignOut = async () => {
    setSigningOut(true);
    await supabase.auth.signOut();
    window.location.href = '/auth/login';
  };

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={signingOut}
      className={cn(
        'rounded-sm border border-band-muted/60 px-2.5 py-1 text-sm font-medium text-band-foreground',
        'hover:border-band-foreground hover:bg-band-foreground/10 disabled:opacity-60',
        'outline-none focus-visible:ring-2 focus-visible:ring-band-foreground focus-visible:ring-offset-2 focus-visible:ring-offset-band',
        className,
      )}
    >
      {signingOut ? 'Signing out...' : 'Sign out'}
    </button>
  );
}
