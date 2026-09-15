import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  handleError,
  formatError,
  isOperationalError,
  ValidationError,
  NetworkError,
  ServerError,
  AuthenticationError,
} from '@/lib/errors/errorHandler';
import { logger } from '@/lib/logging/logger';

vi.mock('@/lib/logging/logger', () => ({
  logger: {
    error: vi.fn(),
    warn: vi.fn(),
  },
}));

describe('Error Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('formatError', () => {
    it('should format ValidationError with code and message', () => {
      const error = new ValidationError('Invalid email format');
      const formatted = formatError(error);

      expect(formatted.code).toBe('VALIDATION_ERROR');
      expect(formatted.message).toBe('Invalid email format');
      expect(formatted.userMessage).toBe('Please check your input and try again.');
    });

    it('should format NetworkError with code and message', () => {
      const error = new NetworkError('Failed to fetch');
      const formatted = formatError(error);

      expect(formatted.code).toBe('NETWORK_ERROR');
      expect(formatted.message).toBe('Failed to fetch');
      expect(formatted.userMessage).toBe('Network error. Please check your connection.');
    });

    it('should format ServerError with code and message', () => {
      const error = new ServerError('Internal server error');
      const formatted = formatError(error);

      expect(formatted.code).toBe('SERVER_ERROR');
      expect(formatted.message).toBe('Internal server error');
      expect(formatted.userMessage).toBe('Server error. Please try again later.');
    });

    it('should format AuthenticationError with code and message', () => {
      const error = new AuthenticationError('Invalid token');
      const formatted = formatError(error);

      expect(formatted.code).toBe('AUTH_ERROR');
      expect(formatted.message).toBe('Invalid token');
      expect(formatted.userMessage).toBe('Authentication failed. Please sign in again.');
    });

    it('should format generic Error with UNKNOWN_ERROR code', () => {
      const error = new Error('Something went wrong');
      const formatted = formatError(error);

      expect(formatted.code).toBe('UNKNOWN_ERROR');
      expect(formatted.message).toBe('Something went wrong');
      expect(formatted.userMessage).toBe('An unexpected error occurred.');
    });
  });

  describe('isOperationalError', () => {
    it('should return true for ValidationError', () => {
      const error = new ValidationError('Invalid input');
      expect(isOperationalError(error)).toBe(true);
    });

    it('should return true for NetworkError', () => {
      const error = new NetworkError('Connection failed');
      expect(isOperationalError(error)).toBe(true);
    });

    it('should return true for ServerError', () => {
      const error = new ServerError('500 error');
      expect(isOperationalError(error)).toBe(true);
    });

    it('should return true for AuthenticationError', () => {
      const error = new AuthenticationError('Unauthorized');
      expect(isOperationalError(error)).toBe(true);
    });

    it('should return false for generic Error', () => {
      const error = new Error('Programming error');
      expect(isOperationalError(error)).toBe(false);
    });
  });

  describe('handleError', () => {
    it('should log operational errors with warn level', () => {
      const error = new ValidationError('Invalid data');
      const context = { field: 'email' };

      handleError(error, context);

      expect(logger.warn).toHaveBeenCalledWith(
        'Operational error occurred',
        expect.objectContaining({
          error: 'Invalid data',
          type: 'ValidationError',
          field: 'email',
        })
      );
    });

    it('should log programming errors with error level', () => {
      const error = new Error('Null pointer exception');
      const context = { component: 'FormInput' };

      handleError(error, context);

      expect(logger.error).toHaveBeenCalledWith(
        'Programming error occurred',
        expect.objectContaining({
          error: 'Null pointer exception',
          type: 'Error',
          component: 'FormInput',
        })
      );
    });

    it('should include stack trace in context', () => {
      const error = new Error('Test error');
      error.stack = 'Error: Test error\n  at test.ts:10:5';

      handleError(error);

      expect(logger.error).toHaveBeenCalledWith(
        'Programming error occurred',
        expect.objectContaining({
          stack: 'Error: Test error\n  at test.ts:10:5',
        })
      );
    });
  });
});
