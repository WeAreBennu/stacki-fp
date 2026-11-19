// An admin corrects a user's details (#197): names, job title, company and
// the sign-in email. Only changed fields are sent. A new email is confirmed
// in a second step, since the user signs in with it from then on. The
// dialog traps focus, closes on Escape (not while saving) and returns focus.

import { useState } from 'react';
import { CircleAlert } from 'lucide-react';
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { eyebrow } from '@/components/ui/traveler';
import type { FieldErrors } from '@/lib/users/accountForm';
import { editUserChanges, editUserValues, type EditUserField } from '@/lib/users/editUserForm';
import type { UpdateUserInput, User } from '@/lib/users/types';
import { alertDestructive, dialogFooter, dialogHeader, dialogTitle, outlineButton, primaryButton } from './adminStyles';
import { EditUserFields } from './EditUserFields';
import { EmailChangeConfirm } from './EmailChangeConfirm';

interface EditUserDialogProps {
  user: User;
  saving: boolean;
  // Why the last save failed (e.g. the email is taken).
  error?: string | null;
  onCancel: () => void;
  onSave: (changes: UpdateUserInput) => void;
}

export function EditUserDialog({ user, saving, error = null, onCancel, onSave }: EditUserDialogProps) {
  const [values, setValues] = useState(() => editUserValues(user));
  const [errors, setErrors] = useState<FieldErrors>({});
  // Set while the admin confirms a new sign-in email.
  const [pending, setPending] = useState<UpdateUserInput | null>(null);

  const handleSubmit = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const result = editUserChanges(user, values);
    if (!result.ok) return setErrors(result.errors);
    setErrors({});
    if (Object.keys(result.changes).length === 0) return onCancel();
    if (result.changes.email) return setPending(result.changes);
    onSave(result.changes);
  };

  const change = (name: EditUserField, value: string) => setValues((current) => ({ ...current, [name]: value }));

  return (
    <Dialog open onOpenChange={(open) => !open && !saving && onCancel()}>
      <DialogContent className="max-w-lg">
        <DialogHeader className={dialogHeader}>
          <p className={eyebrow}>Users · Edit</p>
          <DialogTitle className={dialogTitle}>Edit user</DialogTitle>
        </DialogHeader>
        <DialogDescription className="text-sm text-foreground">
          Details for <span className="font-mono">{user.email}</span>. A blank field is cleared.
        </DialogDescription>
        {error && (
          <div role="alert" className={alertDestructive}>
            <CircleAlert aria-hidden="true" />
            <span className="min-w-0 flex-1">{error}</span>
          </div>
        )}
        {pending ? (
          <EmailChangeConfirm
            from={user.email}
            to={pending.email!}
            saving={saving}
            onBack={() => setPending(null)}
            onConfirm={() => onSave(pending)}
          />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-4">
            <EditUserFields user={user} values={values} errors={errors} onChange={change} />
            <DialogFooter className={dialogFooter}>
              <button type="button" className={outlineButton} onClick={onCancel} disabled={saving}>
                Cancel
              </button>
              <button type="submit" className={primaryButton} disabled={saving}>
                {saving ? 'Saving...' : 'Save changes'}
              </button>
            </DialogFooter>
          </form>
        )}
      </DialogContent>
    </Dialog>
  );
}
