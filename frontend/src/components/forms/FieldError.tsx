// The error line under a field: Crimson, 12px SemiBold, led by the alert icon.

import type { ReactNode } from 'react';
import { CircleAlert } from 'lucide-react';

interface FieldErrorProps {
  id?: string;
  role?: string;
  children: ReactNode;
}

export function FieldError({ id, role, children }: FieldErrorProps) {
  return (
    <p id={id} role={role} className="flex items-center gap-1 text-xs font-semibold text-destructive">
      <CircleAlert className="size-4 shrink-0" aria-hidden="true" />
      {children}
    </p>
  );
}
