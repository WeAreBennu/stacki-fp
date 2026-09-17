// User management component
// Part of Milestone 2: Admin & Permissions

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { UserTable } from './UserTable';
import { CreateUserDialog } from './CreateUserDialog';
import { useUsers } from './useUsers';
import { useUserMutation } from './useUserMutation';

export function UserManagement() {
  const { users, loading, error: fetchError, refetch } = useUsers();
  const mutation = useUserMutation();
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const error = fetchError || mutation.error;

  const handleUserCreated = () => {
    setShowCreateDialog(false);
    refetch();
  };

  const handleUserDeleted = async (userId: string) => {
    if (!confirm('Are you sure you want to permanently delete this user?')) {
      return;
    }

    try {
      await mutation.deleteUser(userId);
      refetch();
    } catch {
      // error already captured in mutation.error
    }
  };

  const handleUserDeactivated = async (userId: string) => {
    try {
      await mutation.deactivateUser(userId);
      refetch();
    } catch {
      // error already captured in mutation.error
    }
  };

  return (
    <div className="space-y-4">
      {error && (
        <Alert className="bg-red-50 border-red-200 text-red-900">
          <AlertDescription>{error}</AlertDescription>
        </Alert>
      )}

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle>Users</CardTitle>
          <Button onClick={() => setShowCreateDialog(true)}>
            Create User
          </Button>
        </CardHeader>
        <CardContent>
          {loading ? (
            <div className="text-center py-8 text-muted-foreground">
              Loading users...
            </div>
          ) : (
            <UserTable
              users={users}
              onDelete={handleUserDeleted}
              onDeactivate={handleUserDeactivated}
            />
          )}
        </CardContent>
      </Card>

      {showCreateDialog && (
        <CreateUserDialog
          open={showCreateDialog}
          onClose={() => setShowCreateDialog(false)}
          onSuccess={handleUserCreated}
        />
      )}
    </div>
  );
}
