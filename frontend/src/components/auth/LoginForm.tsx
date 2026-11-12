// Login entry point. The email link leads: it is how clients sign in. Password
// sign-in is a secondary tab for QP staff (admin/developer); the server
// refuses a password session for a client account.

import { useEffect } from 'react';
import { CircleAlert } from 'lucide-react';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { supabase } from '@/lib/db/supabase';
import { PasswordLoginForm } from './PasswordLoginForm';
import { MagicLinkLoginForm } from './MagicLinkLoginForm';

interface LoginFormProps {
  // Why the server sent the visitor back here (e.g. a client password session).
  notice?: string | null;
}

export function LoginForm({ notice = null }: LoginFormProps) {
  useEffect(() => {
    // Drop the refused session so it is not left in the browser's cookies.
    if (notice) void supabase.auth.signOut();
  }, [notice]);

  return (
    <div className="flex flex-col gap-5">
      {notice && (
        <Alert variant="destructive">
          <CircleAlert aria-hidden="true" className="size-4" />
          <AlertDescription>{notice}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="magic-link">
        <TabsList className="grid w-full grid-cols-2" aria-label="Sign in method">
          <TabsTrigger value="magic-link">Email link</TabsTrigger>
          <TabsTrigger value="password">Password (QP staff)</TabsTrigger>
        </TabsList>

        <TabsContent value="magic-link" className="mt-5">
          <MagicLinkLoginForm />
        </TabsContent>

        <TabsContent value="password" className="mt-5">
          <PasswordLoginForm />
        </TabsContent>
      </Tabs>
    </div>
  );
}
