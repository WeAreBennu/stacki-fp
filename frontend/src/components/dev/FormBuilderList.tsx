// Form Builder List Component
// Lists forms and flows (Forms tab) and reusable modules (Modules tab) for developers

import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import type { FormSchema } from '@/lib/forms/types';
import type { UserRole } from '@/lib/users/types';
import { authFetch } from '@/lib/db/authFetch';
import { FormPermissionsDialog } from './FormPermissionsDialog';
import { FormListSection } from './FormListSection';

interface FormBuilderListProps {
  role?: UserRole;
}

export function FormBuilderList({ role }: FormBuilderListProps) {
  const [schemas, setSchemas] = useState<FormSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [assigningSchema, setAssigningSchema] = useState<FormSchema | null>(null);

  useEffect(() => {
    fetchSchemas();
  }, []);

  const fetchSchemas = async () => {
    try {
      setLoading(true);
      const response = await authFetch('/api/forms');
      if (!response.ok) throw new Error('Failed to fetch forms');

      const data = await response.json();
      setSchemas(data.schemas || []);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load forms');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="container mx-auto py-8">
        <div className="text-center py-12">
          <p className="text-gray-600">Loading forms...</p>
        </div>
      </div>
    );
  }

  // A missing role is treated as a developer, as before roles were passed in.
  const canCreate = role === undefined || role === 'developer';
  const forms = schemas.filter((s) => s.kind !== 'module');
  const modules = schemas.filter((s) => s.kind === 'module');

  return (
    <div className="container mx-auto py-8 space-y-6">
      <div>
        <h1 className="text-3xl font-bold">Form Builder</h1>
        <p className="text-gray-600">Developer Tools</p>
      </div>

      {error && (
        <Alert className="bg-red-50 border-red-200">
          <AlertDescription className="text-red-900">{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="forms">
        <TabsList>
          <TabsTrigger value="forms">Forms</TabsTrigger>
          <TabsTrigger value="modules">Modules</TabsTrigger>
        </TabsList>

        <TabsContent value="forms" className="space-y-4">
          {canCreate && (
            <div className="flex justify-end">
              <Button onClick={() => window.location.href = '/dev/forms/new'}>Create New Form</Button>
            </div>
          )}
          <FormListSection
            items={forms}
            empty={{ text: 'No forms yet', label: 'Create Your First Form', href: '/dev/forms/new' }}
            canCreate={canCreate}
            role={role}
            onAssign={setAssigningSchema}
          />
        </TabsContent>

        <TabsContent value="modules" className="space-y-4">
          {canCreate && (
            <div className="flex justify-end">
              <Button onClick={() => window.location.href = '/dev/forms/new?kind=module'}>Create New Module</Button>
            </div>
          )}
          <FormListSection
            items={modules}
            empty={{ text: 'No modules yet', label: 'Create Your First Module', href: '/dev/forms/new?kind=module' }}
            canCreate={canCreate}
            role={role}
            onAssign={setAssigningSchema}
          />
        </TabsContent>
      </Tabs>

      {assigningSchema && (
        <FormPermissionsDialog
          formId={assigningSchema.id}
          formName={assigningSchema.name}
          open
          onClose={() => setAssigningSchema(null)}
        />
      )}
    </div>
  );
}
