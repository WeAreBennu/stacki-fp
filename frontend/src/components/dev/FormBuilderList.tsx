// Form Builder List Component
// Lists the build sheet flow (Build sheet tab) and its modules (Modules tab)
// for staff. Rows of any other kind are not edited here.

import { useState, useEffect } from 'react';
import { CircleAlert } from 'lucide-react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { eyebrow, pageHeader, pageTitle } from '@/components/ui/traveler';
import type { FormSchema } from '@/lib/forms/types';
import { PageSkeleton } from '@/components/layout/PageSkeleton';
import { authFetch } from '@/lib/db/authFetch';
import { FormListSection } from './FormListSection';
import { BUILD_SHEET_FLOW, moduleSlugsOf } from '@/lib/flows/buildSheet';

// The build sheet is the only flow; its card counts the modules it uses.
const FLOW_MODULE_SLUGS = new Set(moduleSlugsOf(BUILD_SHEET_FLOW));

export function FormBuilderList() {
  const [schemas, setSchemas] = useState<FormSchema[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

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
        <PageSkeleton label="Loading forms..." kind="cards" heading />
      </div>
    );
  }

  const flows = schemas.filter((s) => s.kind === 'flow');
  const modules = schemas.filter((s) => s.kind === 'module');
  const flowModules = modules.filter((m) => FLOW_MODULE_SLUGS.has(m.slug));

  return (
    <div className="container mx-auto py-8 space-y-6">
      <header className={pageHeader}>
        <div>
          <p className={eyebrow}>Developer · Forms</p>
          <h1 className={pageTitle}>Forms</h1>
        </div>
      </header>

      {error && (
        <Alert variant="destructive">
          <CircleAlert className="size-4" aria-hidden="true" />
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Tabs defaultValue="flow">
        <TabsList>
          <TabsTrigger value="flow">Build sheet</TabsTrigger>
          <TabsTrigger value="modules">Modules</TabsTrigger>
        </TabsList>

        <TabsContent value="flow" className="space-y-4">
          <FormListSection items={flows} emptyText="The build sheet flow is missing." flowModules={flowModules} />
        </TabsContent>

        <TabsContent value="modules" className="space-y-4">
          <FormListSection items={modules} emptyText="No modules yet." />
        </TabsContent>
      </Tabs>
    </div>
  );
}
