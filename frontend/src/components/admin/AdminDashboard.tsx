// Admin Dashboard Component
// Part of Issue #14 - Create Admin Dashboard

import { useState, useEffect } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { authFetch } from '@/lib/db/authFetch';

interface DashboardStats {
  totalUsers: number;
  activeUsers: number;
  totalSubmissions: number;
  healthStatus: 'healthy' | 'degraded' | 'unhealthy';
}

export function AdminDashboard() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      setLoading(true);
      
      // Fetch users
      const usersResponse = await authFetch('/api/users');
      if (!usersResponse.ok) throw new Error('Failed to fetch users');
      const users = await usersResponse.json();

      // Fetch health status
      const healthResponse = await fetch('/api/health');
      const healthData = await healthResponse.json();

      setStats({
        totalUsers: users.length,
        activeUsers: users.filter((u: any) => u.is_active).length,
        totalSubmissions: 0, // TODO: Implement when submissions API exists
        healthStatus: healthData.status || 'healthy',
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  };

  const getHealthColor = (status: string) => {
    switch (status) {
      case 'healthy':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'degraded':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'unhealthy':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  if (loading) {
    return (
      <div className="p-8">
        <div className="text-center text-muted-foreground">Loading dashboard...</div>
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
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
        {stats && (
          <div className={`px-4 py-2 rounded-lg border ${getHealthColor(stats.healthStatus)}`}>
            <span className="font-medium">System: {stats.healthStatus}</span>
          </div>
        )}
      </div>

      <nav className="flex gap-4 border-b pb-4">
        <a
          href="/admin"
          className="px-4 py-2 font-medium border-b-2 border-blue-500 text-blue-600"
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
          className="px-4 py-2 font-medium text-gray-600 hover:text-gray-900"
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

      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalUsers}</div>
              <p className="text-sm text-gray-500 mt-1">All registered users</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">
                Active Users
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">{stats.activeUsers}</div>
              <p className="text-sm text-gray-500 mt-1">Currently active accounts</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Submissions
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold">{stats.totalSubmissions}</div>
              <p className="text-sm text-gray-500 mt-1">All form submissions</p>
            </CardContent>
          </Card>
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>Quick Actions</CardTitle>
        </CardHeader>
        <CardContent className="space-y-2">
          <a
            href="/admin/users"
            className="block p-4 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium">Manage Users</div>
            <div className="text-sm text-gray-600">Create, edit, and deactivate user accounts</div>
          </a>
          <a
            href="/admin/submissions"
            className="block p-4 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium">View Submissions</div>
            <div className="text-sm text-gray-600">Search and manage form submissions</div>
          </a>
          <a
            href="/admin/audit"
            className="block p-4 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium">Audit Log</div>
            <div className="text-sm text-gray-600">View system activity and changes</div>
          </a>
          <a
            href="/admin/settings"
            className="block p-4 border rounded-lg hover:bg-gray-50 transition-colors"
          >
            <div className="font-medium">Settings</div>
            <div className="text-sm text-gray-600">ITAR marking text (admins only)</div>
          </a>
        </CardContent>
      </Card>
    </div>
  );
}
