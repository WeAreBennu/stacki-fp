import { logger } from '@/lib/logging/logger';
import {
  formatError,
  isOperationalError,
  ValidationError,
  NetworkError,
  ServerError,
  AuthenticationError,
  type FormattedError,
} from './errorHandler';

export interface ApiErrorResponse {
  status: number;
  body: {
    error: FormattedError;
    timestamp: string;
  };
}

const ERROR_STATUS_CODES: Record<string, number> = {
  ValidationError: 400,
  NetworkError: 503,
  ServerError: 500,
  AuthenticationError: 401,
};

export function createErrorResponse(error: Error): ApiErrorResponse {
  const formatted = formatError(error);
  const status = ERROR_STATUS_CODES[error.name] || 500;

  return {
    status,
    body: {
      error: formatted,
      timestamp: new Date().toISOString(),
    },
  };
}

export function handleApiError(
  error: Error,
  context?: Record<string, unknown>
): ApiErrorResponse {
  const errorContext = {
    error: error.message,
    type: error.name,
    stack: error.stack,
    ...context,
  };

  if (isOperationalError(error)) {
    logger.warn('API error occurred', errorContext);
  } else {
    logger.error('API error occurred', errorContext);
  }

  return createErrorResponse(error);
}
