// Page header for app pages: an eyebrow and the h1 on the left, page-level
// facts and actions on the right, closed by a heavy ink rule.

import type { ReactNode } from 'react';
import { Eyebrow } from '@/components/ui/eyebrow';

interface PageHeaderProps {
  eyebrow: ReactNode;
  title: string;
  children?: ReactNode;
}

export function PageHeader({ eyebrow, title, children }: PageHeaderProps) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4 border-b border-foreground pb-4">
      <div>
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-1 text-3xl font-semibold tracking-tight">{title}</h1>
      </div>
      {children && <div className="flex flex-wrap items-center gap-4">{children}</div>}
    </header>
  );
}
