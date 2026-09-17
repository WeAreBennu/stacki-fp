// Form fields for CreateUserDialog: email, password, role, company name

import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import type { CreateUserInput } from '@/lib/users/types';
import { PasswordStrengthMeter } from './PasswordStrengthMeter';

interface CreateUserFieldsProps {
  formData: CreateUserInput;
  onChange: (formData: CreateUserInput) => void;
  loading: boolean;
}

export function CreateUserFields({ formData, onChange, loading }: CreateUserFieldsProps) {
  return (
    <>
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          value={formData.email}
          onChange={e => onChange({ ...formData, email: e.target.value })}
          required
          disabled={loading}
        />
      </div>

      <div className="space-y-2">
        <Label htmlFor="password">Password</Label>
        <Input
          id="password"
          type="password"
          value={formData.password}
          onChange={e => onChange({ ...formData, password: e.target.value })}
          required
          disabled={loading}
        />
        <PasswordStrengthMeter password={formData.password} />
        <p className="text-xs text-gray-500">
          Min 12 characters, uppercase, lowercase, number, and special character
        </p>
      </div>

      <div className="space-y-2">
        <Label htmlFor="role">Role</Label>
        <select
          id="role"
          className="w-full border rounded-md p-2"
          value={formData.role}
          onChange={e => onChange({ ...formData, role: e.target.value as CreateUserInput['role'] })}
          disabled={loading}
        >
          <option value="client">Client</option>
          <option value="admin">Admin</option>
          <option value="developer">Developer</option>
        </select>
      </div>

      <div className="space-y-2">
        <Label htmlFor="company">Company Name (Optional)</Label>
        <Input
          id="company"
          type="text"
          value={formData.company_name}
          onChange={e => onChange({ ...formData, company_name: e.target.value })}
          disabled={loading}
        />
      </div>
    </>
  );
}
