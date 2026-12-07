import React, { Component, type ReactNode } from 'react';
import * as Sentry from '@sentry/astro';
import { CircleAlert } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { handleError, formatError } from '@/lib/errors/errorHandler';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error): void {
    handleError(error, { boundary: 'ErrorBoundary' });
    Sentry.captureException(error);
  }

  handleReset = (): void => {
    this.setState({ hasError: false, error: null });
  };

  render(): ReactNode {
    if (this.state.hasError && this.state.error) {
      const formatted = formatError(this.state.error);

      return (
        <div
          role="alert"
          className="mx-auto my-8 flex max-w-[600px] flex-col gap-4 rounded-lg border border-destructive bg-accent px-6 py-6 text-foreground"
        >
          <div className="flex items-start gap-3">
            <CircleAlert aria-hidden="true" className="mt-1 size-4 shrink-0 text-destructive" />
            <div className="flex flex-col gap-1">
              <h2 className="text-title-4 text-destructive">Something went wrong</h2>
              <p className="text-sm">
                This part of the page could not load. Try again, and if it keeps happening, send QP the error code.
              </p>
              <p className="text-xs text-muted-foreground">
                Error code: <span className="font-mono">{formatted.code}</span>
              </p>
            </div>
          </div>
          <div className="pl-7">
            <Button type="button" variant="outline" onClick={this.handleReset}>
              Try again
            </Button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
