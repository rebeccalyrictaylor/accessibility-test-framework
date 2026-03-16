// Core exports
export { AccessibilityTestRunner, createTestRunner, RunnerOptions, TestResult } from './core/test-runner';

// Logger and Error Handling
export { Logger, LogLevel, LogEntry, createLogger } from './utils/logger';
export {
  AccessibilityError,
  ValidationError,
  ConfigurationError,
  MCPError,
  ScannerError,
  ReportError,
  PluginError,
  ErrorHandler,
  DefaultErrorHandler,
  createErrorHandler,
} from './utils/error-handler';

// WCAG Compliance
export {
  WCAGLevel,
  WCAGCriterion,
  Violation,
  ComplianceResult,
  WCAGComplianceChecker,
  createWCAGChecker,
} from './wcag/checker';

// DOM Scanner
export {
  DOMScanner,
  ScanOptions,
  ScanResult,
  createDOMScanner,
} from './scanner/dom-scanner';

// MCP Client
export {
  MCPClient,
  MCPRequest,
  MCPResponse,
  MCPClientConfig,
  createMCPClient,
} from './mcp/client';

// Reporting
export {
  ReportGenerator,
  ReportFormat,
  RemediationSuggestion,
  ReportViolation,
  AccessibilityReport,
  createReportGenerator,
} from './reporting/report-generator';

// Configuration
export {
  FrameworkConfig,
  ConfigLoader,
  DEFAULT_CONFIG,
  createConfigLoader,
} from './config/config-loader';

// Plugins
export {
  Plugin,
  PluginContext,
  PluginManager,
  BasePlugin,
  createPluginManager,
} from './plugins/plugin-manager';
