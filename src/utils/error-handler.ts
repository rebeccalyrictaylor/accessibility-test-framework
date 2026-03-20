import { Logger } from './logger';

export class AccessibilityError extends Error {
  constructor(
    message: string,
    public code: string,
    public context?: Record<string, any>,
  ) {
    super(message);
    this.name = 'AccessibilityError';
  }
}

export class ValidationError extends AccessibilityError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, 'VALIDATION_ERROR', context);
    this.name = 'ValidationError';
  }
}

export class ConfigurationError extends AccessibilityError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, 'CONFIGURATION_ERROR', context);
    this.name = 'ConfigurationError';
  }
}

export class MCPError extends AccessibilityError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, 'MCP_ERROR', context);
    this.name = 'MCPError';
  }
}

export class ScannerError extends AccessibilityError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, 'SCANNER_ERROR', context);
    this.name = 'ScannerError';
  }
}

export class ReportError extends AccessibilityError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, 'REPORT_ERROR', context);
    this.name = 'ReportError';
  }
}

export class PluginError extends AccessibilityError {
  constructor(message: string, context?: Record<string, any>) {
    super(message, 'PLUGIN_ERROR', context);
    this.name = 'PluginError';
  }
}

export interface ErrorHandler {
  handle(error: Error, logger: Logger): void;
  recover?(error: Error): boolean;
}

export class DefaultErrorHandler implements ErrorHandler {
  handle(error: Error, logger: Logger): void {
    if (error instanceof AccessibilityError) {
      logger.error(`${error.name}(${error.code}): ${error.message}`, {
        originalError: error,
        context: error.context,
      });
    } else {
      logger.error(`Unexpected error: ${error.message}`, error);
    }
  }

  recover(error: Error): boolean {
    // Override in subclasses to implement recovery strategies
    return false;
  }
}

/**
 * Factory function to create an ErrorHandler
 * @returns New ErrorHandler instance
 */
export const createErrorHandler = (): ErrorHandler => {
  return new DefaultErrorHandler();
};
