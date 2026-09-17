// Submission List Component
// Part of Issue #15 - Implement Admin Submission Management

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import type { SubmissionWithUser, SubmissionFilters, SubmissionStatus } from '@/lib/submissions/types';
import { authFetch } from '@/lib/db/authFetch';

interface SubmissionListResponse {
  submissions: SubmissionWithUser[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export function SubmissionList() {
  const [submissions, setSubmissions] = useState<SubmissionWithUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<SubmissionStatus[]>([]);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [total, setTotal] = useState(0);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkStatus, setBulkStatus] = useState<SubmissionStatus>('processing');
  const [viewingSubmission, setViewingSubmission] = useState<SubmissionWithUser | null>(null);

  useEffect(() => {
    fetchSubmissions();
  }, [page, statusFilter]);

  const fetchSubmissions = async () => {
    try {
      setLoading(true);
      
      const params = new URLSearchParams({
        page: page.toString(),
        limit: '50',
      });

      if (search) {
        params.append('search', search);
      }

      if (statusFilter.length > 0) {
        params.append('status', statusFilter.join(','));
      }

      const response = await authFetch(`/api/submissions?${params}`);
      if (!response.ok) throw new Error('Failed to fetch submissions');

      const data: SubmissionListResponse = await response.json();
      setSubmissions(data.submissions);
      setTotal(data.total);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load submissions');
    } finally {
      setLoading(false);
    }
  };

  const handleSearch = () => {
    setPage(1);
    fetchSubmissions();
  };

  const handleStatusChange = (status: SubmissionStatus) => {
    setStatusFilter(prev => 
      prev.includes(status)
        ? prev.filter(s => s !== status)
        : [...prev, status]
    );
    setPage(1);
  };

  const handleSelectAll = () => {
    if (selectedIds.length === submissions.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(submissions.map(s => s.id));
    }
  };

  const handleSelectOne = (id: string) => {
    setSelectedIds(prev =>
      prev.includes(id)
        ? prev.filter(sid => sid !== id)
        : [...prev, id]
    );
  };

  const handleBulkUpdate = async () => {
    if (selectedIds.length === 0) return;

    try {
      const response = await authFetch('/api/submissions/bulk', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ids: selectedIds,
          status: bulkStatus,
        }),
      });

      if (!response.ok) throw new Error('Failed to update submissions');

      setSelectedIds([]);
      fetchSubmissions();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update submissions');
    }
  };

  const handleExportCSV = () => {
    const headers = ['ID', 'User Email', 'Status', 'Created At', 'Company'];
    const rows = submissions.map(s => [
      s.id,
      s.user_email,
      s.status,
      s.created_at,
      s.form_data?.company_name || '',
    ]);

    const csv = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(',')),
    ].join('\n');

    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `submissions-${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const getStatusColor = (status: SubmissionStatus) => {
    switch (status) {
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'submitted':
        return 'bg-blue-100 text-blue-800';
      case 'processing':
        return 'bg-yellow-100 text-yellow-800';
      case 'completed':
        return 'bg-green-100 text-green-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  if (loading && submissions.length === 0) {
    return (
      <div className="p-8">
        <div className="text-center text-muted-foreground">Loading submissions...</div>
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

  return (
    <div className="p-8 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-bold">Submissions</h1>
        <div className="text-sm text-gray-600">
          {total} total submission{total !== 1 ? 's' : ''}
        </div>
      </div>

      <nav className="flex gap-4 border-b pb-4">
        <a
          href="/admin"
          className="px-4 py-2 font-medium text-gray-600 hover:text-gray-900"
        >
          Dashboard
        </a>
        <a
          href="/admin/users"
          className="px-4 py-2 font-medium text-gray-600 hover:text-gray-900"
        >
          Users
        </a>
        <a
          href="/admin/submissions"
          className="px-4 py-2 font-medium border-b-2 border-blue-500 text-blue-600"
        >
          Submissions
        </a>
        <a
          href="/admin/audit"
          className="px-4 py-2 font-medium text-gray-600 hover:text-gray-900"
        >
          Audit Log
        </a>
      </nav>

      {selectedIds.length > 0 && (
        <Card className="bg-blue-50 border-blue-200">
          <CardContent className="py-4">
            <div className="flex items-center justify-between">
              <span className="font-medium">
                {selectedIds.length} submission{selectedIds.length !== 1 ? 's' : ''} selected
              </span>
              <div className="flex gap-2 items-center">
                <select
                  value={bulkStatus}
                  onChange={(e) => setBulkStatus(e.target.value as SubmissionStatus)}
                  className="border rounded px-3 py-1 text-sm"
                >
                  <option value="processing">Processing</option>
                  <option value="completed">Completed</option>
                  <option value="submitted">Submitted</option>
                </select>
                <Button onClick={handleBulkUpdate} size="sm">
                  Update Status
                </Button>
                <Button onClick={() => setSelectedIds([])} variant="outline" size="sm">
                  Clear
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>Search and Filter</CardTitle>
            <Button onClick={handleExportCSV} variant="outline" size="sm">
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2">
            <Input
              placeholder="Search submissions..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
            />
            <Button onClick={handleSearch}>Search</Button>
          </div>

          <div className="flex gap-2 flex-wrap">
            <span className="text-sm font-medium py-2">Status:</span>
            {(['draft', 'submitted', 'processing', 'completed'] as SubmissionStatus[]).map(status => (
              <button
                key={status}
                onClick={() => handleStatusChange(status)}
                className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                  statusFilter.includes(status)
                    ? getStatusColor(status)
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {status}
              </button>
            ))}
          </div>
        </CardContent>
      </Card>

      {submissions.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center text-gray-500">
            No submissions found
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="p-0">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50 border-b">
                  <tr>
                    <th className="px-6 py-3 text-left">
                      <input
                        type="checkbox"
                        checked={selectedIds.length === submissions.length && submissions.length > 0}
                        onChange={handleSelectAll}
                        className="rounded"
                      />
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">User</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {submissions.map((submission) => (
                    <tr key={submission.id} className="hover:bg-gray-50">
                      <td className="px-6 py-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(submission.id)}
                          onChange={() => handleSelectOne(submission.id)}
                          className="rounded"
                        />
                      </td>
                      <td className="px-6 py-4 text-sm font-mono text-gray-900">
                        {submission.id.slice(0, 8)}...
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <div className="font-medium text-gray-900">{submission.user_email}</div>
                        <div className="text-gray-500">{submission.user_role}</div>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(submission.status)}`}>
                          {submission.status}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-sm text-gray-500">
                        {new Date(submission.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 text-sm">
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setViewingSubmission(submission)}
                        >
                          View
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

      {totalPages > 1 && (
        <div className="flex items-center justify-between">
          <Button
            variant="outline"
            onClick={() => setPage(p => Math.max(1, p - 1))}
            disabled={page === 1}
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
          >
            Next
          </Button>
        </div>
      )}

      <Dialog open={!!viewingSubmission} onOpenChange={(open) => !open && setViewingSubmission(null)}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Submission Details</DialogTitle>
          </DialogHeader>
          
          {viewingSubmission && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">ID</label>
                  <p className="font-mono text-sm">{viewingSubmission.id}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Status</label>
                  <p>
                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(viewingSubmission.status)}`}>
                      {viewingSubmission.status}
                    </span>
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">User</label>
                  <p>{viewingSubmission.user_email}</p>
                  <p className="text-sm text-gray-500">{viewingSubmission.user_role}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Created</label>
                  <p>{new Date(viewingSubmission.created_at).toLocaleString()}</p>
                </div>
              </div>

              {viewingSubmission.notes && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Admin Notes</label>
                  <p className="mt-1 p-3 bg-yellow-50 border border-yellow-200 rounded">
                    {viewingSubmission.notes}
                  </p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-500 mb-2 block">Form Data</label>
                <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                  {Object.entries(viewingSubmission.form_data).map(([key, value]) => (
                    <div key={key} className="border-b border-gray-200 pb-2 last:border-0">
                      <label className="text-xs font-medium text-gray-600 uppercase">
                        {key.replace(/_/g, ' ')}
                      </label>
                      <div className="mt-1">
                        {typeof value === 'object' && value !== null ? (
                          <pre className="text-sm bg-white p-2 rounded border overflow-x-auto">
                            {JSON.stringify(value, null, 2)}
                          </pre>
                        ) : (
                          <p className="text-sm">{String(value)}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <DialogFooter className="pt-4 border-t">
                <div className="flex gap-2 w-full">
                  <select
                    value={viewingSubmission.status}
                    onChange={async (e) => {
                      const newStatus = e.target.value as SubmissionStatus;
                      try {
                        const response = await authFetch(`/api/submissions/${viewingSubmission.id}`, {
                          method: 'PATCH',
                          headers: { 'Content-Type': 'application/json' },
                          body: JSON.stringify({ status: newStatus }),
                        });
                        if (!response.ok) throw new Error('Failed to update');
                        setViewingSubmission({ ...viewingSubmission, status: newStatus });
                        fetchSubmissions();
                      } catch (err) {
                        setError(err instanceof Error ? err.message : 'Failed to update');
                      }
                    }}
                    className="border rounded px-3 py-2 text-sm flex-1"
                  >
                    <option value="draft">Draft</option>
                    <option value="submitted">Submitted</option>
                    <option value="processing">Processing</option>
                    <option value="completed">Completed</option>
                  </select>
                  <Button
                    variant="outline"
                    onClick={() => setViewingSubmission(null)}
                  >
                    Close
                  </Button>
                </div>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
