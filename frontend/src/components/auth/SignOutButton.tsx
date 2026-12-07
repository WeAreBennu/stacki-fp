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
        'h-8 max-sm:min-h-11 rounded-md border border-band-muted/60 px-2.5 text-sm font-semibold text-band-foreground',
        'transition-colors duration-150 hover:border-band-foreground hover:bg-band-foreground/10 disabled:opacity-50',
        'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-band-foreground',
        className,
      )}
    >
      {signingOut ? 'Signing out...' : 'Sign out'}
    </button>
  );
}
