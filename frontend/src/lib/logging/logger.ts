export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
}

interface LogContext {
  [key: string]: unknown;
}

const SENSITIVE_KEYS = new Set([
  'password',
  'token',
  'secret',
  'apikey',
  'api_key',
  'authorization',
  'accesstoken',
  'access_token',
  'refreshtoken',
  'refresh_token',
  'jwt',
  'ssn',
]);

const REDACTED = '[REDACTED]';

function redact(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map(redact);
  }

  if (value && typeof value === 'object') {
    const result: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      result[key] = SENSITIVE_KEYS.has(key.toLowerCase()) ? REDACTED : redact(val);
    }
    return result;
  }

  return value;
}

class Logger {
  private currentLevel: LogLevel = LogLevel.DEBUG;

  setLevel(level: LogLevel): void {
    this.currentLevel = level;
  }

  debug(message: string, context?: LogContext): void {
    if (this.currentLevel <= LogLevel.DEBUG) {
      this.log('DEBUG', message, context, console.log);
    }
  }

  info(message: string, context?: LogContext): void {
    if (this.currentLevel <= LogLevel.INFO) {
      this.log('INFO', message, context, console.log);
    }
  }

  warn(message: string, context?: LogContext): void {
    if (this.currentLevel <= LogLevel.WARN) {
      this.log('WARN', message, context, console.warn);
    }
  }

  error(message: string, context?: LogContext): void {
    if (this.currentLevel <= LogLevel.ERROR) {
      this.log('ERROR', message, context, console.error);
    }
  }

  private log(
    level: string,
    message: string,
    context: LogContext | undefined,
    logFn: (...args: unknown[]) => void
  ): void {
    const timestamp = new Date().toISOString();
    const contextStr = context ? ` ${JSON.stringify(redact(context))}` : '';
    const logMessage = `${timestamp} [${level}] ${message}${contextStr}`;
    logFn(logMessage);
  }
}

export const logger = new Logger();
