// Form fields for CreateUserDialog: email, role, password (staff only), company name

import { fieldClass } from '@/components/ui/traveler';
import { cn } from '@/lib/utils';
import { fieldLabel } from './adminStyles';
import { isStaffRole, type CreateUserInput } from '@/lib/users/types';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface CreateUserFieldsProps {
  formData: CreateUserInput;
  onChange: (formData: CreateUserInput) => void;
  loading: boolean;
}

const label = fieldLabel;
const field = cn(fieldClass, 'w-full disabled:cursor-not-allowed disabled:opacity-50');

// A client has no password, so switching to a client role drops any typed one.
function withRole(formData: CreateUserInput, role: CreateUserInput['role']): CreateUserInput {
  return isStaffRole(role) ? { ...formData, role } : { ...formData, role, password: undefined };
}

export function CreateUserFields({ formData, onChange, loading }: CreateUserFieldsProps) {
  return (
    <>
      <div className="space-y-1.5">
        <label htmlFor="email" className={label}>Email</label>
        <input
          id="email"
          type="email"
          autoComplete="off"
          className={field}
          value={formData.email}
          onChange={e => onChange({ ...formData, email: e.target.value })}
          required
          disabled={loading}
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="role" className={label}>Role</label>
        <select
          id="role"
          className={field}
          value={formData.role}
          onChange={e => onChange(withRole(formData, e.target.value as CreateUserInput['role']))}
          disabled={loading}
        >
          <option value="client">Client</option>
          <option value="admin">Admin</option>
          <option value="developer">Developer</option>
        </select>
      </div>

      {!isStaffRole(formData.role) && (
        <p className="text-xs text-muted-foreground">
          Clients have no password. Creating the account emails them an invite link: they open it, add their details and land on their build sheets. Later they sign in with a one-time email link.
        </p>
      )}

      {isStaffRole(formData.role) && (
        <div className="space-y-1.5">
          <label htmlFor="password" className={label}>Password</label>
          <input
            id="password"
            type="password"
            autoComplete="new-password"
            aria-describedby="password-rules"
            className={field}
            value={formData.password ?? ''}
            onChange={e => onChange({ ...formData, password: e.target.value })}
            required
            disabled={loading}
          />
          <p id="password-rules" className="text-xs text-muted-foreground">
            At least 12 characters, with uppercase, lowercase, a number and a special character
          </p>
          <PasswordStrengthMeter password={formData.password ?? ''} />
        </div>
      )}

      <div className="space-y-1.5">
        <label htmlFor="company" className={label}>
          Company name <span className="font-normal text-muted-foreground">(optional)</span>
        </label>
        <input
          id="company"
          type="text"
          className={field}
          value={formData.company_name}
          onChange={e => onChange({ ...formData, company_name: e.target.value })}
          disabled={loading}
        />
      </div>
    </>
  );
}
