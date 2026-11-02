// Password strength under a new password in Create user: a 6px square-ended
// bar plus the strength word as a status mark. The word always shows, so
// colour never carries the meaning alone.

import { useMemo } from 'react';
import { checkPasswordStrength } from '@/lib/users/validation';
import { cn } from '@/lib/utils';
import { MarkDot, markClass } from './StatusMark';

interface PasswordStrengthMeterProps {
  password: string;
}

function getStrength(score: number): { label: string; bar: string; text: string } {
  if (score < 3) return { label: 'Weak', bar: 'bg-destructive', text: 'text-destructive' };
  if (score < 5) return { label: 'Fair', bar: 'bg-warning', text: 'text-warning' };
  return { label: 'Strong', bar: 'bg-success', text: 'text-success' };
}

export function PasswordStrengthMeter({ password }: PasswordStrengthMeterProps) {
  const strength = useMemo(() => (password ? checkPasswordStrength(password) : null), [password]);

  if (!strength) return null;
  const level = getStrength(strength.score);

  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2">
        <div className="h-1.5 flex-1 overflow-hidden bg-muted">
          <div
            className={cn('h-full transition-[width] duration-150', level.bar)}
            style={{ width: `${(strength.score / 6) * 100}%` }}
          />
        </div>
        <span className={cn(markClass, level.text)}>
          <MarkDot />
          {level.label}
        </span>
      </div>
      {strength.feedback.length > 0 && (
        <ul className="list-disc space-y-0.5 pl-4 text-xs text-muted-foreground">
          {strength.feedback.map((item, index) => (
            <li key={index}>{item}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
