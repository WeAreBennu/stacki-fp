// Inline error for admin list pages: shown above the results so the filters
// stay usable, with a Retry action that repeats the failed request.

import { quietButton } from '@/components/ui/traveler';

interface ListFetchErrorProps {
  message: string;
  onRetry: () => void;
}

export function ListFetchError({ message, onRetry }: ListFetchErrorProps) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-3 border border-destructive/40 bg-destructive/5 px-4 py-3 text-sm"
    >
      <span className="text-destructive">{message}</span>
      <button type="button" onClick={onRetry} className={quietButton}>
        Retry
      </button>
    </div>
  );
}
