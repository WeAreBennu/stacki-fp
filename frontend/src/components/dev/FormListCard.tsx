// Form Builder list card: one schema row with the actions its kind allows.
// Flows show only Assign Access, modules only Edit, forms Edit/Preview/Assign Access.
// Admins may not edit ordinary forms (the edit page redirects them).

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { eyebrow } from '@/components/ui/traveler';
import type { FormSchema } from '@/lib/forms/types';
import type { UserRole } from '@/lib/users/types';

interface FormListCardProps {
  schema: FormSchema;
  role?: UserRole;
  onAssign: (schema: FormSchema) => void;
  // The modules a flow uses. A flow has no steps of its own, so its counts
  // come from these.
  flowModules?: FormSchema[];
}

// ISO date (YYYY-MM-DD) for the created column; falls back to the raw value.
function isoDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toISOString().slice(0, 10);
}

export function FormListCard({ schema, role, onAssign, flowModules = [] }: FormListCardProps) {
  const isAdmin = role === 'admin';
  const kind = schema.kind ?? 'form';
  const editHref = `/dev/forms/${schema.slug}/edit`;
  const steps = kind === 'flow' ? flowModules.flatMap((module) => module.steps) : schema.steps;
  const fieldCount = steps.reduce((sum, step) => sum + step.fields.length, 0);

  return (
    <Card className="shadow-none">
      <CardHeader>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <CardTitle>{schema.name}</CardTitle>
              <Badge variant="secondary" className="rounded-sm font-mono text-mark uppercase tracking-[0.05em]">
                {kind}
              </Badge>
            </div>
            {schema.description && (
              <p className="mt-1 text-sm text-muted-foreground">{schema.description}</p>
            )}
          </div>
          <div className="flex flex-wrap gap-2">
            {kind === 'flow' && (
              <Button variant="outline" size="sm" onClick={() => onAssign(schema)}>
                Assign access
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
                Assign access
              </Button>
            )}
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <dl className="flex flex-wrap gap-x-8 gap-y-3 text-sm text-foreground">
          {[
            ['Version', schema.version],
            ['Steps', steps.length],
            ['Fields', fieldCount],
            ['Created', isoDate(schema.created_at)],
          ].map(([label, value]) => (
            <div key={label}>
              <dt className={eyebrow}>{label}</dt>
              <dd className="mt-0.5 font-mono">{value}</dd>
            </div>
          ))}
        </dl>
      </CardContent>
    </Card>
  );
}
