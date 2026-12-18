import { RequireAuth } from '@/components/auth/RequireAuth';
import { AnalyticsDashboard } from './AnalyticsDashboard';

export function AnalyticsPage() {
  return (
    <RequireAuth allowedRoles={['admin']}>
      <AnalyticsDashboard />
    </RequireAuth>
  );
}
