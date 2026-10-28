// Inline error for admin list pages: shown above the results so the filters
// stay usable, with a Retry action that repeats the failed request.

import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';

interface ListFetchErrorProps {
  message: string;
  onRetry: () => void;
}

export function ListFetchError({ message, onRetry }: ListFetchErrorProps) {
  return (
    <Alert variant="destructive" className="flex flex-wrap items-center justify-between gap-3">
      <AlertDescription>{message}</AlertDescription>
      <Button variant="outline" size="sm" onClick={onRetry}>
        Retry
      </Button>
    </Alert>
  );
}
