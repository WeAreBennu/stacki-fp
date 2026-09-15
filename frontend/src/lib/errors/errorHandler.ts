import { logger } from '@/lib/logging/logger';

export interface FormattedError {
  code: string;
  message: string;
  userMessage: string;
}

export class ValidationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ValidationError';
  }
}

export class NetworkError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'NetworkError';
  }
}

export class ServerError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'ServerError';
  }
}

export class AuthenticationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AuthenticationError';
  }
}

const ERROR_MESSAGES: Record<string, { code: string; userMessage: string }> = {
  ValidationError: {
    code: 'VALIDATION_ERROR',
    userMessage: 'Please check your input and try again.',
  },
  NetworkError: {
    code: 'NETWORK_ERROR',
    userMessage: 'Network error. Please check your connection.',
  },
  ServerError: {
    code: 'SERVER_ERROR',
    userMessage: 'Server error. Please try again later.',
  },
  AuthenticationError: {
    code: 'AUTH_ERROR',
    userMessage: 'Authentication failed. Please sign in again.',
  },
};

export function formatError(error: Error): FormattedError {
  const errorConfig = ERROR_MESSAGES[error.name];

  if (errorConfig) {
    return {
      code: errorConfig.code,
      message: error.message,
      userMessage: errorConfig.userMessage,
    };
  }

  return {
    code: 'UNKNOWN_ERROR',
    message: error.message,
    userMessage: 'An unexpected error occurred.',
  };
}

export function isOperationalError(error: Error): boolean {
  return (
    error instanceof ValidationError ||
    error instanceof NetworkError ||
    error instanceof ServerError ||
    error instanceof AuthenticationError
  );
}

export function handleError(error: Error, context?: Record<string, unknown>): void {
  const errorContext = {
    error: error.message,
    type: error.name,
    stack: error.stack,
    ...context,
  };

  if (isOperationalError(error)) {
    logger.warn('Operational error occurred', errorContext);
  } else {
    logger.error('Programming error occurred', errorContext);
  }
}
