// Inline error for admin list pages: shown above the results so the filters
// stay usable, with a Retry action that repeats the failed request.

import { CircleAlert } from 'lucide-react';
import { alertDestructive, outlineButton, smallButton } from './adminStyles';
import { cn } from '@/lib/utils';

interface ListFetchErrorProps {
  message: string;
  onRetry: () => void;
}

export function ListFetchError({ message, onRetry }: ListFetchErrorProps) {
  return (
    <div role="alert" className={cn(alertDestructive, 'items-center')}>
      <CircleAlert aria-hidden="true" />
      <span className="min-w-0 flex-1">{message}</span>
      <button type="button" onClick={onRetry} className={cn(outlineButton, smallButton)}>
        Retry
      </button>
    </div>
  );
}
