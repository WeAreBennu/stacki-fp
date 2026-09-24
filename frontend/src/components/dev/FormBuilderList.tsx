// Form Builder List Component
// List all form schemas for developers

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import type { FormSchema } from '@/lib/forms/types';
import { authFetch } from '@/lib/db/authFetch';
import { FormPermissionsDialog } from './FormPermissionsDialog';

export function FormBuilderList() {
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

  return (
    <div className="container mx-auto py-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold">Form Builder</h1>
          <p className="text-gray-600">Developer Tools</p>
        </div>
        <Button onClick={() => window.location.href = '/dev/forms/new'}>
          Create New Form
        </Button>
      </div>

      {/* Error */}
      {error && (
        <Alert className="bg-red-50 border-red-200">
          <AlertDescription className="text-red-900">{error}</AlertDescription>
        </Alert>
      )}

      {/* Forms List */}
      {schemas.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <p className="text-gray-600 mb-4">No forms yet</p>
            <Button onClick={() => window.location.href = '/dev/forms/new'}>
              Create Your First Form
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4">
          {schemas.map((schema) => (
            <Card key={schema.id}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle>{schema.name}</CardTitle>
                    {schema.description && (
                      <p className="text-sm text-gray-600 mt-1">{schema.description}</p>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.location.href = `/dev/forms/${schema.slug}/edit`}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => window.open(`/forms/${schema.slug}`, '_blank')}
                    >
                      Preview
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => setAssigningSchema(schema)}
                    >
                      Assign Access
                    </Button>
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
                    <span className="font-medium">Fields:</span>{' '}
                    {schema.steps.reduce((sum, step) => sum + step.fields.length, 0)}
                  </div>
                  <div>
                    <span className="font-medium">Created:</span>{' '}
                    {new Date(schema.created_at).toLocaleDateString()}
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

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
