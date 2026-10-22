// Create user dialog component
// Part of Milestone 2: Admin & Permissions

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { eyebrow, quietButton } from '@/components/ui/traveler';
import type { CreateUserInput } from '@/lib/users/types';
import { useUserMutation } from './useUserMutation';
import { CreateUserFields } from './CreateUserFields';

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (email: string) => void;
}

const primaryButton =
  'inline-flex h-9 items-center justify-center rounded-sm bg-primary px-4 text-sm font-medium text-primary-foreground hover:bg-primary/90 outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-60';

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
          <p className={eyebrow}>Users · New account</p>
          <DialogTitle className="text-xl font-semibold">Create New User</DialogTitle>
        </DialogHeader>

        {error && (
          <p role="alert" className="border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <CreateUserFields formData={formData} onChange={setFormData} loading={loading} />

          <DialogFooter>
            <button type="button" className={quietButton} onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className={primaryButton} disabled={loading}>
              {loading ? 'Creating...' : 'Create User'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
