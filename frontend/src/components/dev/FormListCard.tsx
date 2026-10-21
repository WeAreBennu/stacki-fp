// Form Builder list card: one schema row with the actions its kind allows.
// Flows show only Assign Access, modules only Edit, forms Edit/Preview/Assign Access.
// Admins may not edit ordinary forms (the edit page redirects them).

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import type { FormSchema } from '@/lib/forms/types';
import type { UserRole } from '@/lib/users/types';

interface FormListCardProps {
  schema: FormSchema;
  role?: UserRole;
  onAssign: (schema: FormSchema) => void;
}

export function FormListCard({ schema, role, onAssign }: FormListCardProps) {
  const isAdmin = role === 'admin';
  const kind = schema.kind ?? 'form';
  const editHref = `/dev/forms/${schema.slug}/edit`;
  const fieldCount = schema.steps.reduce((sum, step) => sum + step.fields.length, 0);

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center justify-between">
          <div>
            <CardTitle>{schema.name}</CardTitle>
            {schema.description && (
              <p className="text-sm text-gray-600 mt-1">{schema.description}</p>
            )}
          </div>
          <div className="flex gap-2">
            {kind === 'flow' && (
              <Button variant="outline" size="sm" onClick={() => onAssign(schema)}>
                Assign Access
              </Button>
            )}
            {kind === 'module' && (
              <Button variant="outline" size="sm" onClick={() => window.location.href = editHref}>
                Edit
              </Button>
            )}
            {kind === 'form' && !isAdmin && (
              <Button variant="outline" size="sm" onClick={() => window.location.href = editHref}>
                Edit
              </Button>
            )}
            {kind === 'form' && (
              <Button variant="outline" size="sm" onClick={() => window.open(`/forms/${schema.slug}`, '_blank')}>
                Preview
              </Button>
            )}
            {kind === 'form' && (
              <Button variant="outline" size="sm" onClick={() => onAssign(schema)}>
                Assign Access
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="flex gap-6 text-sm text-gray-600">
          <div>
            <span className="font-medium">Version:</span> {schema.version}
          </div>
          <div>
            <span className="font-medium">Steps:</span> {schema.steps.length}
          </div>
          <div>
            <span className="font-medium">Fields:</span> {fieldCount}
          </div>
          <div>
            <span className="font-medium">Created:</span>{' '}
            {new Date(schema.created_at).toLocaleDateString()}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
