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
    <Alert className="bg-red-50 border-red-200 text-red-900">
      <div className="flex items-center justify-between gap-4">
        <AlertDescription>{message}</AlertDescription>
        <Button onClick={onRetry} variant="outline" size="sm">
          Retry
        </Button>
      </div>
    </Alert>
  );
}
