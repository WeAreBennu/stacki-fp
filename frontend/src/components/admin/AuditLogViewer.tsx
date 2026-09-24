// Audit Log Viewer Component
// Part of Issue #16 - Create Audit Log Viewer

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import type { AuditLogWithUser, AuditFilters, AuditAction, ResourceType } from '@/lib/audit/types';
import { calculateDiff } from '@/lib/audit/diffCalculator';
import { authFetch } from '@/lib/db/authFetch';

interface AuditListResponse {
  logs: AuditLogWithUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function AuditLogViewer() {
  const [logs, setLogs] = useState<AuditLogWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [hasLoaded, setHasLoaded] = useState(false);
  const latestRequest = useRef(0);
  const [error, setError] = useState<string | null>(null);
  const [actionFilter, setActionFilter] = useState<AuditAction[]>([]);
  const [resourceFilter, setResourceFilter] = useState<ResourceType[]>([]);
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [viewingLog, setViewingLog] = useState<AuditLogWithUser | null>(null);

  useEffect(() => {
    fetchLogs();
  }, [page, actionFilter, resourceFilter, dateFrom, dateTo]);

  const fetchLogs = async () => {
    // Filters can change faster than responses arrive; only the latest wins
    const requestId = ++latestRequest.current;
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
      });

      if (actionFilter.length > 0) {
        params.append('action', actionFilter.join(','));
      }

      if (resourceFilter.length > 0) {
        params.append('resource_type', resourceFilter.join(','));
      }

      if (dateFrom) {
        params.append('date_from', new Date(dateFrom).toISOString());
      }

      if (dateTo) {
        params.append('date_to', new Date(dateTo).toISOString());
      }

      const response = await authFetch(`/api/audit?${params}`);
      if (!response.ok) throw new Error('Failed to fetch audit logs');

      const data: AuditListResponse = await response.json();
      if (requestId !== latestRequest.current) return;
      setLogs(data.logs);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      if (requestId !== latestRequest.current) return;
      setError(err instanceof Error ? err.message : 'Failed to load audit logs');
    } finally {
      if (requestId === latestRequest.current) {
        setLoading(false);
        setHasLoaded(true);
      }
    }
  };

  const handleActionToggle = (action: AuditAction) => {
    setActionFilter(prev =>
      prev.includes(action)
        ? prev.filter(a => a !== action)
        : [...prev, action]
    );
    setPage(1);
  };

  const handleResourceToggle = (resource: ResourceType) => {
    setResourceFilter(prev =>
      prev.includes(resource)
        ? prev.filter(r => r !== resource)
        : [...prev, resource]
    );
    setPage(1);
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'User', 'Action', 'Resource Type', 'Resource ID', 'Created At'];
    const rows = logs.map(log => [
      log.id,
      log.user_email || 'System',
      log.action,
      log.resource_type,
      log.resource_id || '',
      log.created_at,
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `audit-log-${new Date().toISOString().split('T')[0]}.csv`);
    link.style.display = 'none';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getActionColor = (action: AuditAction) => {
    switch (action) {
      case 'INSERT':
        return 'bg-green-100 text-green-800';
      case 'UPDATE':
        return 'bg-blue-100 text-blue-800';
      case 'DELETE':
        return 'bg-red-100 text-red-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  // Full-page loader only on first load; refetches keep the filters mounted
  if (loading && !hasLoaded) {
    return (
      <div className="p-8">
        <div className="text-center text-muted-foreground">Loading audit logs...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-8">
        <Alert className="bg-red-50 border-red-200 text-red-900">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      </div>
    );
  }

  const diffs = viewingLog ? calculateDiff(viewingLog.old_data, viewingLog.new_data) : [];

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Audit Log</h1>
        <div className="text-sm text-gray-600">
          {total} total entr{total !== 1 ? 'ies' : 'y'}
        </div>
      </div>

      <div className="flex gap-4 border-b pb-4">
        <div className="px-4 py-2 font-medium text-gray-600">Dashboard</div>
        <div className="px-4 py-2 font-medium text-gray-600">Users</div>
        <div className="px-4 py-2 font-medium text-gray-600">Submissions</div>
        <div className="px-4 py-2 font-medium border-b-2 border-blue-500 text-blue-600">
          Audit Log
        </div>
      </div>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Filters</CardTitle>
            <Button onClick={handleExportCSV} variant="outline" size="sm">
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="date-from" className="text-sm font-medium mb-2 block">Date From</label>
              <Input
                id="date-from"
                type="date"
                value={dateFrom}
                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
              />
            </div>
            <div>
              <label htmlFor="date-to" className="text-sm font-medium mb-2 block">Date To</label>
              <Input
                id="date-to"
                type="date"
                value={dateTo}
                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
              />
            </div>
          </div>

          <div>
            <span className="text-sm font-medium mb-2 block">Action:</span>
            <div className="flex gap-2 flex-wrap">
              {(['INSERT', 'UPDATE', 'DELETE'] as AuditAction[]).map(action => (
                <button
                  key={action}
                  onClick={() => handleActionToggle(action)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    actionFilter.includes(action)
                      ? getActionColor(action)
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {action}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-sm font-medium mb-2 block">Resource Type:</span>
            <div className="flex gap-2 flex-wrap">
              {(['user', 'submission', 'form', 'profile', 'permission'] as ResourceType[]).map(resource => (
                <button
                  key={resource}
                  onClick={() => handleResourceToggle(resource)}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    resourceFilter.includes(resource)
                      ? 'bg-purple-100 text-purple-800'
                      : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                  }`}
                >
                  {resource}
                </button>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      <div aria-busy={loading} className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
      {logs.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            No audit logs found
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Time</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Action</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Resource</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {logs.map((log) => (
                    <tr key={log.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4 text-sm text-gray-900">
                        {new Date(log.created_at).toLocaleString()}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="font-medium text-gray-900">{log.user_email || 'System'}</div>
                        {log.user_role && <div className="text-gray-500">{log.user_role}</div>}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(log.action)}`}>
                          {log.action}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="font-medium text-gray-900">{log.resource_type}</div>
                        {log.resource_id && (
                          <div className="text-gray-500 font-mono text-xs">{log.resource_id.slice(0, 8)}...</div>
                        )}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setViewingLog(log)}
                        >
                          View Details
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}
      </div>

      <div className="flex items-center justify-between">
        <Button
          variant="outline"
          onClick={() => setPage(p => Math.max(1, p - 1))}
          disabled={page === 1}
          aria-label="Previous page"
        >
          Previous
        </Button>
        <span className="text-sm text-gray-600">
          Page {page} of {totalPages}
        </span>
        <Button
          variant="outline"
          onClick={() => setPage(p => Math.min(totalPages, p + 1))}
          disabled={page === totalPages}
          aria-label="Next page"
        >
          Next
        </Button>
      </div>

      <Dialog open={!!viewingLog} onOpenChange={(open) => !open && setViewingLog(null)}>
        <DialogContent className="sm:max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Audit Log Details</DialogTitle>
          </DialogHeader>
          
          {viewingLog && (
            <div className="min-w-0 space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Time</label>
                  <p>{new Date(viewingLog.created_at).toLocaleString()}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">User</label>
                  <p>{viewingLog.user_email || 'System'}</p>
                  {viewingLog.user_role && <p className="text-sm text-gray-500">{viewingLog.user_role}</p>}
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Action</label>
                  <p>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getActionColor(viewingLog.action)}`}>
                      {viewingLog.action}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Resource</label>
                  <p>{viewingLog.resource_type}</p>
                  {viewingLog.resource_id && (
                    <p className="text-sm text-gray-500 font-mono">{viewingLog.resource_id}</p>
                  )}
                </div>
              </div>

              {diffs.length > 0 && (
                <div>
                  <label className="text-sm font-medium text-gray-500 mb-2 block">Changes</label>
                  <div className="bg-gray-50 rounded-lg p-4 space-y-2">
                    {diffs.map((diff, index) => (
                      <div key={index} className="border-b border-gray-200 pb-2 last:border-0">
                        <div className="font-medium text-sm text-gray-700">{diff.field}</div>
                        <div className="grid grid-cols-2 gap-4 mt-1">
                          <div>
                            <div className="text-xs text-gray-500">Old Value</div>
                            <div className="text-sm bg-red-50 p-2 rounded border border-red-200">
                              {diff.old_value === null ? (
                                <span className="text-gray-400 italic">null</span>
                              ) : typeof diff.old_value === 'object' ? (
                                <pre className="text-xs whitespace-pre-wrap break-all">{JSON.stringify(diff.old_value, null, 2)}</pre>
                              ) : (
                                String(diff.old_value)
                              )}
                            </div>
                          </div>
                          <div>
                            <div className="text-xs text-gray-500">New Value</div>
                            <div className="text-sm bg-green-50 p-2 rounded border border-green-200">
                              {diff.new_value === null ? (
                                <span className="text-gray-400 italic">null</span>
                              ) : typeof diff.new_value === 'object' ? (
                                <pre className="text-xs whitespace-pre-wrap break-all">{JSON.stringify(diff.new_value, null, 2)}</pre>
                              ) : (
                                String(diff.new_value)
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {diffs.length === 0 && (
                <div className="text-center text-gray-500 py-4">
                  No changes to display
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
