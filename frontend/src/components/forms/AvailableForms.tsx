// Lists the forms the signed-in user can open and fill out. GET /api/forms
// is already scoped server-side (permissionsService.ts) - a client only
// gets back forms they've been granted access to; admin/developer see all.

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { authFetch } from '@/lib/db/authFetch';

interface AvailableForm {
  id: string;
  slug: string;
  name: string;
  description?: string;
}

export function AvailableForms() {
  const [schemas, setSchemas] = useState<AvailableForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const response = await authFetch('/api/forms');
        if (!response.ok) throw new Error('Failed to load forms');
        const data = await response.json();
        setSchemas(data.schemas || []);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load forms');
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) {
    return <div className="p-8 text-center text-muted-foreground">Loading forms...</div>;
  }

  if (error) {
    return (
      <div className="max-w-2xl mx-auto p-8">
        <Alert className="bg-red-50 border-red-200">
          <AlertDescription className="text-red-900">{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto py-8 px-4 space-y-6">
      <h1 className="text-2xl font-bold">Available Forms</h1>

      {schemas.length === 0 ? (
        <p className="text-muted-foreground">No forms available yet. Check back soon.</p>
      ) : (
        <div className="grid gap-4">
          {schemas.map(schema => (
            <a key={schema.id} href={`/forms/${schema.slug}`} className="block">
              <Card className="hover:bg-accent transition-colors">
                <CardHeader>
                  <CardTitle>{schema.name}</CardTitle>
                </CardHeader>
                {schema.description && (
                  <CardContent>
                    <p className="text-sm text-muted-foreground">{schema.description}</p>
                  </CardContent>
                )}
              </Card>
            </a>
          ))}
        </div>
      )}
    </div>
  );
}
