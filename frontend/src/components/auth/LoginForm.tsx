// Login entry point: password tab for staff (admin/developer), magic link
// tab for customer accounts.

import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { PasswordLoginForm } from './PasswordLoginForm';
import { MagicLinkLoginForm } from './MagicLinkLoginForm';

export function LoginForm() {
  return (
    <Tabs defaultValue="password">
      <TabsList className="grid w-full grid-cols-2 mb-4" aria-label="Sign in method">
        <TabsTrigger value="password">Password</TabsTrigger>
        <TabsTrigger value="magic-link">Magic Link</TabsTrigger>
      </TabsList>

      <TabsContent value="password">
        <PasswordLoginForm />
      </TabsContent>

      <TabsContent value="magic-link">
        <MagicLinkLoginForm />
      </TabsContent>
    </Tabs>
  );
}
