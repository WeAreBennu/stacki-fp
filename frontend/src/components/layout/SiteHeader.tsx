// Site header: renders nothing (no header element at all) until a session
// is confirmed, so a signed-out page never gains the header's height.

import { useState, useEffect } from 'react';
import { SignOutButton } from '@/components/auth/SignOutButton';
import { supabase } from '@/lib/db/supabase';

export function SiteHeader() {
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setVisible(!!session);
    });
  }, []);

  if (!visible) return null;

  return (
    <header className="flex shrink-0 justify-end px-4 py-2">
      <SignOutButton />
    </header>
  );
}
