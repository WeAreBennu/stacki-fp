// Form Builder list section: the cards for one tab, or its empty state.

import { Card, CardContent } from '@/components/ui/card';
import type { FormSchema } from '@/lib/forms/types';
import { FormListCard } from './FormListCard';

interface FormListSectionProps {
  items: FormSchema[];
  emptyText: string;
  flowModules?: FormSchema[];
}

export function FormListSection({ items, emptyText, flowModules }: FormListSectionProps) {
  if (items.length === 0) {
    return (
      <Card className="border-dashed border-input shadow-none">
        <CardContent className="py-12 text-center">
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="grid gap-4">
      {items.map((schema) => (
        <FormListCard key={schema.id} schema={schema} flowModules={flowModules} />
      ))}
    </div>
  );
}
