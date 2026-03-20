import * as fs from 'fs';
import * as path from 'path';

export enum LogLevel {
  DEBUG = 'debug',
  INFO = 'info',
  WARN = 'warn',
  ERROR = 'error',
}

export interface LogEntry {
  timestamp: string;
  level: LogLevel;
  message: string;
  context?: Record<string, any>;
  stack?: string;
}

export class Logger {
  private logLevel: LogLevel = LogLevel.INFO;
  private logs: LogEntry[] = [];
  private logFile?: string;

  constructor(logLevel?: LogLevel, logFile?: string) {
    if (logLevel) {
      this.logLevel = logLevel;
    }
    if (logFile) {
      this.logFile = logFile;
      this.ensureLogDirectory();
    }
  }

  private ensureLogDirectory(): void {
    if (!this.logFile) return;
    const dir = path.dirname(this.logFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }

  private shouldLog(level: LogLevel): boolean {
    const levels = [LogLevel.DEBUG, LogLevel.INFO, LogLevel.WARN, LogLevel.ERROR];
    return levels.indexOf(level) >= levels.indexOf(this.logLevel);
  }

  private formatMessage(level: LogLevel, message: string, context?: Record<string, any>): string {
    const timestamp = new Date().toISOString();
    const ctx = context ? ` ${JSON.stringify(context)}` : '';
    return `[${timestamp}] [${level.toUpperCase()}] ${message}${ctx}`;
  }

  private writeLog(entry: LogEntry): void {
    this.logs.push(entry);
    
    if (this.logFile) {
      const formatted = this.formatMessage(entry.level, entry.message, entry.context);
      fs.appendFileSync(this.logFile, formatted + '\n', 'utf-8');
    }
  }

  debug(message: string, context?: Record<string, any>): void {
    if (this.shouldLog(LogLevel.DEBUG)) {
      const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.DEBUG,
        message,
        context,
      };
      this.writeLog(entry);
      console.debug(this.formatMessage(LogLevel.DEBUG, message, context));
    }
  }

  info(message: string, context?: Record<string, any>): void {
    if (this.shouldLog(LogLevel.INFO)) {
      const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.INFO,
        message,
        context,
      };
      this.writeLog(entry);
      console.info(this.formatMessage(LogLevel.INFO, message, context));
    }
  }

  warn(message: string, context?: Record<string, any>): void {
    if (this.shouldLog(LogLevel.WARN)) {
      const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.WARN,
        message,
        context,
      };
      this.writeLog(entry);
      console.warn(this.formatMessage(LogLevel.WARN, message, context));
    }
  }

  error(message: string, error?: Error | Record<string, any>, context?: Record<string, any>): void {
    if (this.shouldLog(LogLevel.ERROR)) {
      const errorContext = {
        ...context,
        ...(error instanceof Error ? { errorMessage: error.message, stack: error.stack } : error),
      };
      
      const entry: LogEntry = {
        timestamp: new Date().toISOString(),
        level: LogLevel.ERROR,
        message,
        context: errorContext,
        stack: error instanceof Error ? error.stack : undefined,
      };
      this.writeLog(entry);
      console.error(this.formatMessage(LogLevel.ERROR, message, errorContext));
    }
  }

  getLogs(): LogEntry[] {
    return [...this.logs];
  }

  clearLogs(): void {
    this.logs = [];
  }

  setLogLevel(level: LogLevel): void {
    this.logLevel = level;
  }
}

/**
 * Factory function to create a Logger
 * @param logLevel - Optional log level (default: INFO)
 * @param logFile - Optional file path for file logging
 * @returns New Logger instance
 */
export const createLogger = (logLevel?: LogLevel, logFile?: string): Logger => {
  return new Logger(logLevel, logFile);
};
