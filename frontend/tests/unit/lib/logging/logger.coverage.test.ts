import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { logger, LogLevel } from '@/lib/logging/logger';

describe('logger (coverage)', () => {
  let logSpy: ReturnType<typeof vi.spyOn>;
  let warnSpy: ReturnType<typeof vi.spyOn>;
  let errorSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    logSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    warnSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});
    errorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logger.setLevel(LogLevel.DEBUG);
  });

  afterEach(() => {
    vi.restoreAllMocks();
    logger.setLevel(LogLevel.DEBUG);
  });

  it('logs without context when none is given', () => {
    logger.info('plain');
    expect(logSpy).toHaveBeenCalledTimes(1);
    const line = logSpy.mock.calls[0][0] as string;
    expect(line).toMatch(/^\S+ \[INFO\] plain$/);
  });

  it('redacts sensitive keys nested in arrays and objects, case-insensitively', () => {
    logger.warn('auth', {
      list: [{ Password: 'p1', name: 'a' }, 'plain', 7],
      nested: { access_token: 'tok', inner: { jwt: 'j', ok: true } },
      nothing: null,
    });
    const line = warnSpy.mock.calls[0][0] as string;
    expect(line).toContain('[WARN] auth');
    expect(line).toContain('"Password":"[REDACTED]"');
    expect(line).toContain('"name":"a"');
    expect(line).toContain('"plain"');
    expect(line).toContain('"access_token":"[REDACTED]"');
    expect(line).toContain('"jwt":"[REDACTED]"');
    expect(line).toContain('"ok":true');
    expect(line).toContain('"nothing":null');
    expect(line).not.toContain('"p1"');
    expect(line).not.toContain('"tok"');
  });

  it('routes levels to the matching console method', () => {
    logger.debug('d');
    logger.error('e');
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);
    expect(logSpy.mock.calls[0][0]).toContain('[DEBUG] d');
    expect(errorSpy.mock.calls[0][0]).toContain('[ERROR] e');
  });

  it('suppresses messages below the configured level', () => {
    logger.setLevel(LogLevel.WARN);
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');
    expect(logSpy).not.toHaveBeenCalled();
    expect(warnSpy).toHaveBeenCalledTimes(1);
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it('only emits ERROR at ERROR level', () => {
    logger.setLevel(LogLevel.ERROR);
    logger.warn('w');
    logger.error('e');
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).toHaveBeenCalledTimes(1);
  });

  it('emits INFO but not DEBUG at INFO level', () => {
    logger.setLevel(LogLevel.INFO);
    logger.debug('d');
    logger.info('i');
    expect(logSpy).toHaveBeenCalledTimes(1);
    expect(logSpy.mock.calls[0][0]).toContain('[INFO] i');
  });

  it('silences every level, error included, when set above ERROR', () => {
    // setLevel takes a number at runtime (e.g. parsed from config); anything
    // above LogLevel.ERROR turns logging off.
    logger.setLevel((LogLevel.ERROR + 1) as LogLevel);
    logger.debug('d');
    logger.info('i');
    logger.warn('w');
    logger.error('e');
    expect(logSpy).not.toHaveBeenCalled();
    expect(warnSpy).not.toHaveBeenCalled();
    expect(errorSpy).not.toHaveBeenCalled();
  });
});
