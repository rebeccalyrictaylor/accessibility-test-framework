import { Logger, LogLevel } from '../utils/logger';
import { MCPClient, createMCPClient } from '../mcp/client';
import { WCAGComplianceChecker, WCAGLevel, createWCAGChecker } from '../wcag/checker';
import { DOMScanner, ScanOptions, createDOMScanner } from '../scanner/dom-scanner';
import { ReportGenerator, createReportGenerator } from '../reporting/report-generator';
import { ConfigLoader, FrameworkConfig, createConfigLoader } from '../config/config-loader';
import { PluginManager, createPluginManager } from '../plugins/plugin-manager';
import { DefaultErrorHandler, AccessibilityError } from '../utils/error-handler';
import { Runner } from 'mocha';

export interface MCPScanOptions {
  tags?: string[];  // e.g., ['wcag21aa', 'wcag2aa']
  width?: number;   // Viewport width
  height?: number;  // Viewport height
}
export interface RunnerOptions {
  configPath?: string;
  wcagLevel?: WCAGLevel;
  verbose?: boolean;
  logFile?: string;
}

export interface TestResult {
  passed: boolean;
  score: number;
  totalViolations: number;
  details: Record<string, any>;
}

export class AccessibilityTestRunner {
  private logger: Logger;
  private configLoader: ConfigLoader;
  private config: FrameworkConfig;
  private wcagChecker: WCAGComplianceChecker;
  private domScanner: DOMScanner;
  private reportGenerator: ReportGenerator;
  private pluginManager: PluginManager;
  private mcpClient?: MCPClient;
  private errorHandler: DefaultErrorHandler;

  constructor(options: RunnerOptions = {}) {
    // Initialize logger
    const logLevel = options.verbose ? LogLevel.DEBUG : LogLevel.INFO;
    this.logger = new Logger(logLevel, options.logFile);

    // Initialize all components
    this.configLoader = createConfigLoader(this.logger);
    this.config = this.configLoader.loadConfig(options.configPath);
    
    if (options.wcagLevel) {
      this.config.wcagLevel = options.wcagLevel;
    }

    this.wcagChecker = createWCAGChecker(this.logger);
    this.domScanner = createDOMScanner(this.logger);
    this.reportGenerator = createReportGenerator(this.logger);
    this.pluginManager = createPluginManager(this.logger);
    this.errorHandler = new DefaultErrorHandler();

    // Initialize MCP client if enabled
    if (this.config.mcp.enabled && this.config.mcp.url) {
      this.mcpClient = createMCPClient({
        url: this.config.mcp.url,
        timeout: this.config.mcp.timeout,
        retries: this.config.mcp.retries,
        logger: this.logger,
      });
    }

    this.logger.info('Test runner initialized', {
      wcagLevel: this.config.wcagLevel,
      framework: this.config.testFramework,
    });
  }

  async initialize(): Promise<void> {
    try {
      // Validate configuration
      const validation = this.configLoader.validateConfig(this.config);
      if (!validation.valid) {
        validation.errors.forEach(err => this.logger.error(err));
        throw new AccessibilityError(
          'Configuration validation failed',
          'CONFIG_VALIDATION_ERROR',
          { errors: validation.errors }
        );
      }

      // Load plugins
      if (this.config.plugins && this.config.plugins.length > 0) {
        for (const pluginConfig of this.config.plugins) {
          try {
            await this.pluginManager.loadPlugin(
              pluginConfig.path,
              pluginConfig.name,
              pluginConfig.config
            );
          } catch (error) {
            this.logger.warn(`Failed to load plugin ${pluginConfig.name}`, error as Error);
          }
        }
      }

      // Test MCP connection if enabled
      // if (this.mcpClient) {
      //   const isHealthy = await this.mcpClient.healthCheck();
      //   if (!isHealthy) {
      //     this.logger.warn('MCP server health check failed');
      //   }
      // }

      this.logger.info('Test runner ready for execution');
    } catch (error) {
      this.errorHandler.handle(error as Error, this.logger);
      throw error;
    }
  }

  /**
   * Scan DOM content for accessibility violations
   * @param htmlContent - HTML content to scan
   * @param url - Optional URL for context
   * @param options - Scan options
   * @returns Test result
   */
  async scanDOM(htmlContent: string, url?: string, options?: ScanOptions): Promise<TestResult> {
    try {
      this.logger.info('Starting DOM scan', { url });

      // Scan DOM
      const scanResult = await this.domScanner.scanDocument(
        this.createDocument(htmlContent),
        options
      );

      // Notify plugins
      scanResult.violations.forEach(v => {
        this.pluginManager.notifyViolationDetected(v);
      });

      // Check WCAG compliance
      const { valid } = this.wcagChecker.validateViolations(scanResult.violations);
      const complianceResult = this.wcagChecker.checkCompliance(
        valid,
        this.config.wcagLevel
      );

      // Generate report
      const report = this.reportGenerator.generateReport(
        valid,
        this.config.wcagLevel,
        url
      );

      // Notify plugins of report
      await this.pluginManager.notifyReportGenerated(report);

      // Save reports
      for (const format of this.config.reporting.format) {
        const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
        const filename = `accessibility-report-${timestamp}.${format}`;
        const outputPath = `${this.config.reporting.outputDir}/${filename}`;
        
        await this.reportGenerator.saveReport(report, format, outputPath);
      }

      const passed = report.score >= (this.config.ci.failThreshold || 70);

      return {
        passed,
        score: report.score,
        totalViolations: report.summary.totalViolations,
        details: report,
      };
    } catch (error) {
      this.errorHandler.handle(error as Error, this.logger);
      throw error;
    }
  }
  /**
   * Scan URL for accessibility violations
   * @param url - URL to scan
   * @param options - Scan options
   * @returns Test result
   */  async scanURL(url: string, options?: MCPScanOptions): Promise<TestResult> {
    try {
      if (!this.mcpClient) {
        throw new AccessibilityError(
          'MCP client not available for URL scanning',
          'MCP_NOT_ENABLED'
        );
      }

    // Apply defaults from config if not provided
    // const defaultOptions: MCPScanOptions = {
    //   tags: ['wcag21aa'],
    //   width: 1280,
    //   height: 800,
    //   ...options,
    // };

      this.logger.info('Starting URL scan', { url });
      const result = await this.mcpClient.scanURL(url);
      const violations = JSON.parse(result.content[0].text).violations;
      const numViolations = violations.length;

      this.logger.info('\n\nURL scan completed', { url });
      this.logger.info('Violations detected', { numViolations });
      
      // Process results...
      return {
        passed: numViolations === 0,
        score: numViolations,
        totalViolations: numViolations,
        details: violations
      };
    } catch (error) {
      this.errorHandler.handle(error as Error, this.logger);
      throw error;
    }
  }

  private createDocument(htmlContent: string): Document {
    // For Node.js environment, we need a document-like object
    // In a browser environment, use the actual DOM
    const dom = new (require('jsdom').JSDOM)(htmlContent);
    return dom.window.document;
  }

  async cleanup(): Promise<void> {
    this.logger.info('Cleaning up test runner');
    await this.pluginManager.destroyAll();
  }

  getConfig(): FrameworkConfig {
    return this.config;
  }

  getLogger(): Logger {
    return this.logger;
  }

  getPluginManager(): PluginManager {
    return this.pluginManager;
  }

  getWCAGChecker(): WCAGComplianceChecker {
    return this.wcagChecker;
  }
}

/**
 * Factory function to create an AccessibilityTestRunner
 * @param options - Runner options
 * @returns New AccessibilityTestRunner instance
 */
export const createTestRunner = (options?: RunnerOptions): AccessibilityTestRunner => {
  return new AccessibilityTestRunner(options);
};
