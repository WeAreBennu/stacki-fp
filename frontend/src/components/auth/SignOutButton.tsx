// Sign-out control in the app header. The header only renders it for a
// signed-in user (it knows from Astro.locals.user), so it needs no session
// check of its own.

import { useState } from 'react';
import { Button } from '@/components/ui/button';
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
    <Button
      variant="outline"
      size="sm"
      onClick={handleSignOut}
      disabled={signingOut}
      // On the dark header band the outline button inverts.
      className={cn(
        'border-band-muted/60 bg-transparent text-band-foreground shadow-none',
        'hover:border-band-foreground hover:bg-band-foreground/10 hover:text-band-foreground',
        'focus-visible:ring-band-foreground/60',
        className,
      )}
    >
      {signingOut ? 'Signing out...' : 'Sign out'}
    </Button>
  );
}
