import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logger, LogLevel } from '@/lib/logging/logger';

describe('Logger', () => {
  let consoleLogSpy: ReturnType<typeof vi.spyOn>;
  let consoleWarnSpy: ReturnType<typeof vi.spyOn>;
  let consoleErrorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    consoleLogSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    consoleWarnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe('debug', () => {
    it('should log debug message with timestamp and level', () => {
      logger.debug('Debug message');

      expect(consoleLogSpy).toHaveBeenCalledOnce();
      const logCall = consoleLogSpy.mock.calls[0][0];
      expect(logCall).toContain('[DEBUG]');
      expect(logCall).toContain('Debug message');
      expect(logCall).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should log debug message with context object', () => {
      const context = { userId: '123', action: 'test' };
      logger.debug('Debug with context', context);

      expect(consoleLogSpy).toHaveBeenCalledOnce();
      const logCall = consoleLogSpy.mock.calls[0][0];
      expect(logCall).toContain('[DEBUG]');
      expect(logCall).toContain('Debug with context');
      expect(logCall).toContain(JSON.stringify(context));
    });
  });

  describe('info', () => {
    it('should log info message with timestamp and level', () => {
      logger.info('Info message');

      expect(consoleLogSpy).toHaveBeenCalledOnce();
      const logCall = consoleLogSpy.mock.calls[0][0];
      expect(logCall).toContain('[INFO]');
      expect(logCall).toContain('Info message');
      expect(logCall).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should log info message with context object', () => {
      const context = { requestId: 'abc-123' };
      logger.info('Info with context', context);

      expect(consoleLogSpy).toHaveBeenCalledOnce();
      const logCall = consoleLogSpy.mock.calls[0][0];
      expect(logCall).toContain('[INFO]');
      expect(logCall).toContain('Info with context');
      expect(logCall).toContain(JSON.stringify(context));
    });
  });

  describe('warn', () => {
    it('should log warning message with timestamp and level', () => {
      logger.warn('Warning message');

      expect(consoleWarnSpy).toHaveBeenCalledOnce();
      const logCall = consoleWarnSpy.mock.calls[0][0];
      expect(logCall).toContain('[WARN]');
      expect(logCall).toContain('Warning message');
      expect(logCall).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should log warning message with context object', () => {
      const context = { code: 'DEPRECATED_API' };
      logger.warn('Warning with context', context);

      expect(consoleWarnSpy).toHaveBeenCalledOnce();
      const logCall = consoleWarnSpy.mock.calls[0][0];
      expect(logCall).toContain('[WARN]');
      expect(logCall).toContain('Warning with context');
      expect(logCall).toContain(JSON.stringify(context));
    });
  });

  describe('error', () => {
    it('should log error message with timestamp and level', () => {
      logger.error('Error message');

      expect(consoleErrorSpy).toHaveBeenCalledOnce();
      const logCall = consoleErrorSpy.mock.calls[0][0];
      expect(logCall).toContain('[ERROR]');
      expect(logCall).toContain('Error message');
      expect(logCall).toMatch(/\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/);
    });

    it('should log error message with context object', () => {
      const context = { stack: 'Error stack trace', code: 500 };
      logger.error('Error with context', context);

      expect(consoleErrorSpy).toHaveBeenCalledOnce();
      const logCall = consoleErrorSpy.mock.calls[0][0];
      expect(logCall).toContain('[ERROR]');
      expect(logCall).toContain('Error with context');
      expect(logCall).toContain(JSON.stringify(context));
    });
  });

  describe('redaction', () => {
    it('redacts a top-level password field', () => {
      logger.info('Login attempt', { email: 'a@b.com', password: 'hunter2' });

      const logCall = consoleLogSpy.mock.calls[0][0];
      expect(logCall).toContain('"email":"a@b.com"');
      expect(logCall).toContain('"password":"[REDACTED]"');
      expect(logCall).not.toContain('hunter2');
    });

    it('redacts common sensitive key variants case-insensitively', () => {
      logger.error('Auth failure', {
        Token: 'abc',
        api_key: 'def',
        accessToken: 'ghi',
        Authorization: 'Bearer xyz',
      });

      const logCall = consoleErrorSpy.mock.calls[0][0];
      expect(logCall).not.toContain('abc');
      expect(logCall).not.toContain('def');
      expect(logCall).not.toContain('ghi');
      expect(logCall).not.toContain('xyz');
    });

    it('redacts sensitive fields nested inside a context object', () => {
      logger.warn('Request failed', { user: { id: '1', password: 'hunter2' } });

      const logCall = consoleWarnSpy.mock.calls[0][0];
      expect(logCall).toContain('"id":"1"');
      expect(logCall).toContain('"password":"[REDACTED]"');
      expect(logCall).not.toContain('hunter2');
    });

    it('leaves non-sensitive context untouched', () => {
      const context = { userId: '123', action: 'test' };
      logger.debug('Debug with context', context);

      const logCall = consoleLogSpy.mock.calls[0][0];
      expect(logCall).toContain(JSON.stringify(context));
    });
  });

  describe('setLevel', () => {
    it('should filter logs below the set level', () => {
      logger.setLevel(LogLevel.WARN);

      logger.debug('Should not log');
      logger.info('Should not log');
      logger.warn('Should log');
      logger.error('Should log');

      expect(consoleLogSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).toHaveBeenCalledOnce();
      expect(consoleErrorSpy).toHaveBeenCalledOnce();
    });

    it('should allow all logs when level is DEBUG', () => {
      logger.setLevel(LogLevel.DEBUG);

      logger.debug('Debug');
      logger.info('Info');
      logger.warn('Warn');
      logger.error('Error');

      expect(consoleLogSpy).toHaveBeenCalledTimes(2);
      expect(consoleWarnSpy).toHaveBeenCalledOnce();
      expect(consoleErrorSpy).toHaveBeenCalledOnce();
    });

    it('should only log errors when level is ERROR', () => {
      logger.setLevel(LogLevel.ERROR);

      logger.debug('Should not log');
      logger.info('Should not log');
      logger.warn('Should not log');
      logger.error('Should log');

      expect(consoleLogSpy).not.toHaveBeenCalled();
      expect(consoleWarnSpy).not.toHaveBeenCalled();
      expect(consoleErrorSpy).toHaveBeenCalledOnce();
    });
  });
});
