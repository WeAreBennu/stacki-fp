import { describe, it, expect, vi, beforeEach } from 'vitest';
import {
  handleApiError,
  createErrorResponse,
} from '@/lib/errors/apiErrorHandler';
import {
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

describe('API Error Handler', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe('createErrorResponse', () => {
    it('should create error response with status 400 for ValidationError', () => {
      const error = new ValidationError('Invalid email');
      const response = createErrorResponse(error);

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toBe('Invalid email');
      expect(response.body.error.userMessage).toBe('Please check your input and try again.');
    });

    it('should create error response with status 503 for NetworkError', () => {
      const error = new NetworkError('Connection timeout');
      const response = createErrorResponse(error);

      expect(response.status).toBe(503);
      expect(response.body.error.code).toBe('NETWORK_ERROR');
    });

    it('should create error response with status 500 for ServerError', () => {
      const error = new ServerError('Database connection failed');
      const response = createErrorResponse(error);

      expect(response.status).toBe(500);
      expect(response.body.error.code).toBe('SERVER_ERROR');
    });

    it('should create error response with status 401 for AuthenticationError', () => {
      const error = new AuthenticationError('Token expired');
      const response = createErrorResponse(error);

      expect(response.status).toBe(401);
      expect(response.body.error.code).toBe('AUTH_ERROR');
    });

    it('should create error response with status 500 for generic Error', () => {
      const error = new Error('Unexpected error');
      const response = createErrorResponse(error);

      expect(response.status).toBe(500);
      expect(response.body.error.code).toBe('UNKNOWN_ERROR');
    });

    it('should include timestamp in error response', () => {
      const error = new Error('Test error');
      const response = createErrorResponse(error);

      expect(response.body.timestamp).toBeDefined();
      expect(typeof response.body.timestamp).toBe('string');
    });
  });

  describe('handleApiError', () => {
    it('should log error and return error response', () => {
      const error = new ValidationError('Invalid input');
      const context = { endpoint: '/api/submit', method: 'POST' };

      const response = handleApiError(error, context);

      expect(logger.warn).toHaveBeenCalledWith(
        'API error occurred',
        expect.objectContaining({
          error: 'Invalid input',
          type: 'ValidationError',
          endpoint: '/api/submit',
          method: 'POST',
        })
      );

      expect(response.status).toBe(400);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should log programming errors with error level', () => {
      const error = new Error('Null reference');
      const context = { endpoint: '/api/data' };

      handleApiError(error, context);

      expect(logger.error).toHaveBeenCalledWith(
        'API error occurred',
        expect.objectContaining({
          error: 'Null reference',
          type: 'Error',
          endpoint: '/api/data',
        })
      );
    });

    it('should include request context in logs', () => {
      const error = new ServerError('Database error');
      const context = {
        endpoint: '/api/users',
        method: 'GET',
        userId: '123',
      };

      handleApiError(error, context);

      expect(logger.warn).toHaveBeenCalledWith(
        'API error occurred',
        expect.objectContaining({
          endpoint: '/api/users',
          method: 'GET',
          userId: '123',
        })
      );
    });
  });
});
