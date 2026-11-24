// Account details the user can see but not change themselves: QP manages
// them (an admin changes email or role from user management).

import { eyebrow } from '@/components/ui/traveler';

interface ManagedDetailsProps {
  email: string;
  roleLabel: string;
}

export function ManagedDetails({ email, roleLabel }: ManagedDetailsProps) {
  return (
    <div className="flex flex-col gap-2">
      <ul aria-label="Managed by QP" className="grid gap-3 sm:grid-cols-2">
        <li className="flex flex-col gap-0.5">
          <span className={eyebrow}>Email</span>
          <span className="break-all font-mono text-sm">{email}</span>
        </li>
        <li className="flex flex-col gap-0.5">
          <span className={eyebrow}>Role</span>
          <span className="text-sm">{roleLabel}</span>
        </li>
      </ul>
      <p className="text-xs text-muted-foreground">To change your email or role, ask a QP admin.</p>
    </div>
  );
}
