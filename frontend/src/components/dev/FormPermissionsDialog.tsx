// Assign which client users can view/fill a form (form_permissions).
// admin/developer always have full access regardless of this table - see
// src/lib/forms/permissionsService.ts.

import { useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useFormPermissions } from './useFormPermissions';
import { useUsers } from '@/components/admin/useUsers';
import { eyebrow } from '@/components/ui/traveler';

interface FormPermissionsDialogProps {
  formId: string;
  formName: string;
  open: boolean;
  onClose: () => void;
}

export function FormPermissionsDialog({ formId, formName, open, onClose }: FormPermissionsDialogProps) {
  const { permissions, loading, error, grant, revoke } = useFormPermissions(formId);
  const { users } = useUsers();
  const [selectedUserId, setSelectedUserId] = useState('');
  const [actionError, setActionError] = useState<string | null>(null);

  const clientUsers = users.filter(u => u.role === 'client');
  const grantedUserIds = new Set(permissions.map(p => p.user_id));
  const grantedUsers = clientUsers.filter(u => grantedUserIds.has(u.id));
  const availableUsers = clientUsers.filter(u => !grantedUserIds.has(u.id));

  const handleGrant = async () => {
    try {
      setActionError(null);
      await grant(selectedUserId);
      setSelectedUserId('');
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to grant access');
    }
  };

  const handleRevoke = async (userId: string) => {
    try {
      setActionError(null);
      await revoke(userId);
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to revoke access');
    }
  };

  return (
    <Dialog open={open} onOpenChange={isOpen => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="border-b-2 border-border-strong pb-3">
          <p className={eyebrow}>Forms · Assign access</p>
          <DialogTitle className="text-title-4">Manage access: {formName}</DialogTitle>
        </DialogHeader>

        {(error || actionError) && (
          <Alert variant="destructive">
            <CircleAlert className="size-4" aria-hidden="true" />
            <AlertDescription>{error || actionError}</AlertDescription>
          </Alert>
        )}

        <div className="space-y-2">
          <h3 className={eyebrow}>Has access</h3>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading...</p>
          ) : grantedUsers.length === 0 ? (
            <p className="text-sm text-muted-foreground">No clients have access yet.</p>
          ) : (
            <ul className="divide-y divide-border border-y border-border">
              {grantedUsers.map(user => (
                <li key={user.id} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                  <span className="truncate font-mono">{user.email}</span>
                  <Button variant="outline" size="sm" onClick={() => handleRevoke(user.id)}>
                    Revoke
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center gap-2">
          {/* items lets the trigger show the picked client's email, not their id */}
          <Select
            value={selectedUserId}
            onValueChange={id => id && setSelectedUserId(id)}
            items={availableUsers.map(user => ({ value: user.id, label: user.email }))}
          >
            <SelectTrigger aria-label="Client" className="flex-1">
              <SelectValue placeholder="Choose a client..." />
            </SelectTrigger>
            <SelectContent>
              {availableUsers.map(user => (
                <SelectItem key={user.id} value={user.id}>
                  {user.email}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={handleGrant} disabled={!selectedUserId}>
            Grant
          </Button>
        </div>

        <DialogFooter className="border-t border-border pt-3">
          <Button variant="outline" onClick={onClose}>
            Done
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
