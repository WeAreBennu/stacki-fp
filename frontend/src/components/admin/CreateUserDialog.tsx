// Create user dialog component
// Part of Milestone 2: Admin & Permissions

import { useState } from 'react';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { Eyebrow } from '@/components/ui/eyebrow';
import type { CreateUserInput } from '@/lib/users/types';
import { useUserMutation } from './useUserMutation';
import { CreateUserFields } from './CreateUserFields';

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (email: string) => void;
}

export function CreateUserDialog({ open, onClose, onSuccess }: CreateUserDialogProps) {
  const [formData, setFormData] = useState<CreateUserInput>({
    email: '',
    password: '',
    role: 'client',
    company_name: '',
  });
  const { loading, error, createUser } = useUserMutation();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await createUser(formData);
      onSuccess(formData.email);
    } catch {
      // error already captured in mutation state
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className="border-b border-foreground pb-3">
          <Eyebrow>Users · New account</Eyebrow>
          <DialogTitle>Create New User</DialogTitle>
        </DialogHeader>

        {error && (
          <Alert variant="destructive">
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <CreateUserFields formData={formData} onChange={setFormData} loading={loading} />

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose} disabled={loading}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? 'Creating...' : 'Create User'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
