// Form Builder list section: the cards for one tab, or its empty state.
// Create buttons appear only when the viewer may create (see FormBuilderList).

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import type { FormSchema } from '@/lib/forms/types';
import type { UserRole } from '@/lib/users/types';
import { FormListCard } from './FormListCard';

export interface FormListEmptyState {
  text: string;
  label: string;
  href: string;
}

interface FormListSectionProps {
  items: FormSchema[];
  empty: FormListEmptyState;
  canCreate: boolean;
  role?: UserRole;
  onAssign: (schema: FormSchema) => void;
  flowModules?: FormSchema[];
}

export function FormListSection({ items, empty, canCreate, role, onAssign, flowModules }: FormListSectionProps) {
  if (items.length === 0) {
    return (
      <Card className="border-dashed border-input shadow-none">
        <CardContent className="py-12 text-center">
          <p className="mb-4 text-sm text-muted-foreground">{empty.text}</p>
          {canCreate && (
            <Button onClick={() => window.location.href = empty.href}>{empty.label}</Button>
          )}
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {items.map((schema) => (
        <FormListCard key={schema.id} schema={schema} role={role} onAssign={onAssign} flowModules={flowModules} />
      ))}
    </div>
  );
}
