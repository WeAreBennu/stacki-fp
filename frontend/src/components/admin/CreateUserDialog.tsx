// Create user dialog component
// Part of Milestone 2: Admin & Permissions

import { useState } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog';
import { CircleAlert } from 'lucide-react';
import { eyebrow } from '@/components/ui/traveler';
import { alertDestructive, dialogFooter, dialogHeader, dialogTitle, outlineButton, primaryButton } from './adminStyles';
import type { CreateUserInput } from '@/lib/users/types';
import type { ClientSignInMode } from '@/lib/auth/clientSignInMode';
import { useUserMutation } from './useUserMutation';
import { CreateUserFields } from './CreateUserFields';

interface CreateUserDialogProps {
  open: boolean;
  onClose: () => void;
  onSuccess: (email: string, role: CreateUserInput['role']) => void;
  mode: ClientSignInMode;
}

export function CreateUserDialog({ open, onClose, onSuccess, mode }: CreateUserDialogProps) {
  const [formData, setFormData] = useState<CreateUserInput>({
    email: '',
    role: 'client',
    company_name: '',
  });
  const { loading, error, createUser } = useUserMutation();

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    try {
      await createUser(formData);
      onSuccess(formData.email, formData.role);
    } catch {
      // error already captured in mutation state
    }
  };

  return (
    <Dialog open={open} onOpenChange={(isOpen) => !isOpen && onClose()}>
      <DialogContent className="max-w-md">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>Users · New account</p>
          <DialogTitle className={dialogTitle}>Create user</DialogTitle>
        </DialogHeader>

        {error && (
          <div role="alert" className={alertDestructive}>
            <CircleAlert aria-hidden="true" />
            <span className="min-w-0 flex-1">{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <CreateUserFields formData={formData} onChange={setFormData} loading={loading} mode={mode} />

          <DialogFooter className={dialogFooter}>
            <button type="button" className={outlineButton} onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className={primaryButton} disabled={loading}>
              {loading ? 'Creating...' : 'Create user'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
