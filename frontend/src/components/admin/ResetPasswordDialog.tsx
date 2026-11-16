// An admin sets a new temporary password for a user. Without email this is
// the only way back into an account. The user must choose their own password
// on their next sign-in; the admin shares this one out of band.

import { useState } from 'react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow, fieldClass } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';
import type { User } from '@/lib/users/types';
import { CircleAlert } from 'lucide-react';
import { alertDestructive, dialogFooter, dialogHeader, dialogTitle, fieldLabel, outlineButton, primaryButton } from './adminStyles';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface ResetPasswordDialogProps {
  user: User;
  saving: boolean;
  // Why the last attempt failed (e.g. a rule the password broke).
  error?: string | null;
  onCancel: () => void;
  onConfirm: (password: string) => void;
}

export function ResetPasswordDialog({ user, saving, error = null, onCancel, onConfirm }: ResetPasswordDialogProps) {
  const [password, setPassword] = useState('');

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    onConfirm(password);
  };

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-w-md">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>Users · Password</p>
          <DialogTitle className={dialogTitle}>Reset password</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          Set a temporary password for <span className="font-mono">{user.email}</span>. No email is sent: share it
          with them yourself. They choose their own when they next sign in.
        </DialogDescription>
        {error && (
          <div role="alert" className={alertDestructive}>
            <CircleAlert aria-hidden="true" />
            <span className="min-w-0 flex-1">{error}</span>
          </div>
        )}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="space-y-1.5">
            <label htmlFor="reset-password" className={fieldLabel}>Temporary password</label>
            <input
              id="reset-password"
              type="password"
              autoComplete="new-password"
              aria-describedby="reset-password-rules"
              className={cn(fieldClass, 'w-full')}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              disabled={saving}
            />
            <p id="reset-password-rules" className="text-xs text-muted-foreground">
              At least 12 characters, with uppercase, lowercase, a number and a special character
            </p>
            <PasswordStrengthMeter password={password} />
          </div>
          <DialogFooter className={dialogFooter}>
            <button type="button" className={outlineButton} onClick={onCancel} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className={primaryButton} disabled={saving}>
              {saving ? 'Saving...' : 'Set temporary password'}
            </button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
