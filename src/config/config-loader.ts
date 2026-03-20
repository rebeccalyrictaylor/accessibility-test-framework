import * as fs from 'fs';
import * as path from 'path';
import * as yaml from 'js-yaml';
import { Logger } from '../utils/logger';
import { ConfigurationError } from '../utils/error-handler';
import { WCAGLevel } from '../wcag/checker';
import { ScanOptions } from '../scanner/dom-scanner';
import { ReportFormat } from '../reporting/report-generator';

export interface FrameworkConfig {
  projectName: string;
  wcagLevel: WCAGLevel;
  testFramework: 'jest' | 'mocha';
  scanner: {
    options: ScanOptions;
    customRules?: string[];
  };
  mcp: {
    enabled: boolean;
    url?: string;
    timeout?: number;
    retries?: number;
  };
  reporting: {
    format: ReportFormat[];
    outputDir: string;
    verbose: boolean;
  };
  logging: {
    level: 'debug' | 'info' | 'warn' | 'error';
    file?: string;
  };
  plugins: Array<{
    name: string;
    path: string;
    config?: Record<string, any>;
  }>;
  ci: {
    enabled: boolean;
    failThreshold?: number;
    reportOnFailure?: boolean;
  };
}

export const DEFAULT_CONFIG: FrameworkConfig = {
  projectName: 'accessibility-test-framework',
  wcagLevel: WCAGLevel.AA,
  testFramework: 'jest',
  scanner: {
    options: {
      includeHidden: false,
      checkImages: true,
      checkForms: true,
      checkHeadings: true,
      checkContrast: false,
      checkKeyboard: true,
      checkLabels: true,
      checkARIA: true,
    },
  },
  mcp: {
    enabled: false,
  },
  reporting: {
    format: ['json', 'html'],
    outputDir: './reports',
    verbose: false,
  },
  logging: {
    level: 'info',
  },
  plugins: [],
  ci: {
    enabled: false,
    failThreshold: 70,
    reportOnFailure: true,
  },
};

export class ConfigLoader {
  private logger: Logger;

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  /**
   * Load configuration from file or use defaults
   * @param configPath - Optional path to config file (JSON/YAML)
   * @returns Loaded configuration merged with defaults
   * @throws ConfigurationError if file cannot be loaded or parsed
   */
  loadConfig(configPath?: string): FrameworkConfig {
    if (!configPath) {
      this.logger.info('Using default configuration');
      return { ...DEFAULT_CONFIG };
    }

    try {
      if (!fs.existsSync(configPath)) {
        throw new ConfigurationError(`Configuration file not found: ${configPath}`);
      }

      const ext = path.extname(configPath).toLowerCase();
      let config: FrameworkConfig;

      if (ext === '.json') {
        config = this.loadJSON(configPath);
      } else if (ext === '.yaml' || ext === '.yml') {
        config = this.loadYAML(configPath);
      } else {
        throw new ConfigurationError(`Unsupported config file format: ${ext}`);
      }

      // Merge with defaults
      const mergedConfig = this.mergeConfigs(DEFAULT_CONFIG, config);
      
      this.logger.info('Configuration loaded successfully', {
        configPath,
        wcagLevel: mergedConfig.wcagLevel,
        testFramework: mergedConfig.testFramework,
      });

      return mergedConfig;
    } catch (error) {
      if (error instanceof ConfigurationError) {
        throw error;
      }
      throw new ConfigurationError(`Failed to load configuration: ${(error as Error).message}`, {
        configPath,
        originalError: (error as Error).message,
      });
    }
  }

  private loadJSON(filePath: string): FrameworkConfig {
    const content = fs.readFileSync(filePath, 'utf-8');
    return JSON.parse(content);
  }

  private loadYAML(filePath: string): FrameworkConfig {
    const content = fs.readFileSync(filePath, 'utf-8');
    return yaml.load(content) as FrameworkConfig;
  }

  private mergeConfigs(defaults: FrameworkConfig, custom: Partial<FrameworkConfig>): FrameworkConfig {
    return {
      projectName: custom.projectName ?? defaults.projectName,
      wcagLevel: custom.wcagLevel ?? defaults.wcagLevel,
      testFramework: custom.testFramework ?? defaults.testFramework,
      scanner: {
        options: {
          ...defaults.scanner.options,
          ...custom.scanner?.options,
        },
        customRules: custom.scanner?.customRules ?? defaults.scanner.customRules,
      },
      mcp: {
        ...defaults.mcp,
        ...custom.mcp,
      },
      reporting: {
        ...defaults.reporting,
        ...custom.reporting,
      },
      logging: {
        ...defaults.logging,
        ...custom.logging,
      },
      plugins: custom.plugins ?? defaults.plugins,
      ci: {
        ...defaults.ci,
        ...custom.ci,
      },
    };
  }

  saveConfig(config: FrameworkConfig, filePath: string): void {
    try {
      const ext = path.extname(filePath).toLowerCase();
      let content = '';

      if (ext === '.json') {
        content = JSON.stringify(config, null, 2);
      } else if (ext === '.yaml' || ext === '.yml') {
        content = yaml.dump(config, { indent: 2 });
      } else {
        throw new ConfigurationError(`Unsupported config file format: ${ext}`);
      }

      const dir = path.dirname(filePath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      fs.writeFileSync(filePath, content, 'utf-8');
      this.logger.info('Configuration saved', { filePath });
    } catch (error) {
      throw new ConfigurationError('Failed to save configuration', {
        filePath,
        originalError: (error as Error).message,
      });
    }
  }
  /**
   * Validate configuration against schema
   * @param config - Configuration to validate
   * @returns Validation result with errors if invalid
   */  validateConfig(config: FrameworkConfig): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!config.projectName || typeof config.projectName !== 'string') {
      errors.push('projectName must be a non-empty string');
    }

    if (!Object.values(WCAGLevel).includes(config.wcagLevel)) {
      errors.push(`wcagLevel must be one of: ${Object.values(WCAGLevel).join(', ')}`);
    }

    if (!['jest', 'mocha'].includes(config.testFramework)) {
      errors.push('testFramework must be either "jest" or "mocha"');
    }

    if (!fs.existsSync(config.reporting.outputDir)) {
      try {
        fs.mkdirSync(config.reporting.outputDir, { recursive: true });
      } catch (e) {
        errors.push(`Cannot create reporting output directory: ${config.reporting.outputDir}`);
      }
    }

    if (config.mcp.enabled && !config.mcp.url) {
      errors.push('MCP URL must be specified when MCP is enabled');
    }

    return {
      valid: errors.length === 0,
      errors,
    };
  }
}

/**
 * Factory function to create a ConfigLoader
 * @param logger - Optional logger instance
 * @returns New ConfigLoader instance
 */
export const createConfigLoader = (logger?: Logger): ConfigLoader => {
  return new ConfigLoader(logger);
};
