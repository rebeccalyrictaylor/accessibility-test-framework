#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';
import { createTestRunner, TestResult } from './core/test-runner';
import { createLogger, LogLevel } from './utils/logger';
import { WCAGLevel } from './wcag/checker';

interface CliArgs {
  help?: boolean;
  version?: boolean;
  config?: string;
  wcagLevel?: string;
  verbose?: boolean;
  output?: string;
  format?: string;
  url?: string;
}

function parseArgs(): CliArgs {
  const args: CliArgs = {};
  process.argv.slice(2).forEach((arg, i, arr) => {
    if (arg === '--help' || arg === '-h') {
      args.help = true;
    } else if (arg === '--version' || arg === '-v') {
      args.version = true;
    } else if (arg === '--verbose') {
      args.verbose = true;
    } else if (arg === '--config') {
      args.config = arr[i + 1];
    } else if (arg === '--wcagLevel') {
      args.wcagLevel = arr[i + 1];
    } else if (arg === '--output') {
      args.output = arr[i + 1];
    } else if (arg === '--format') {
      args.format = arr[i + 1];
    } else if (arg === '--url') {
      args.url = arr[i + 1];
    }
  });
  return args;
}

function showHelp(): void {
  console.log(`
Accessibility Test Framework CLI

Usage:
  npx a11y-test [options]

Options:
  -h, --help              Show this help message
  -v, --version           Show version
  --config <file>         Configuration file (JSON/YAML)
  --wcagLevel <level>     WCAG level: A, AA, AAA (default: AA)
  --verbose               Enable verbose logging
  --output <dir>          Output directory for reports
  --format <fmt>          Report format: json, html, csv, junit
  --url <url>             Specific URL to scan

Examples:
  npx a11y-test
  npx a11y-test --config a11y.config.json
  npx a11y-test --wcagLevel AAA --verbose
  npx a11y-test --url https://slalom.com --output ./reports

For more information, visit: https://github.com/yourusername/accessibility-test-framework
  `);
}

function showVersion(): void {
  const pkg = JSON.parse(
    fs.readFileSync(path.join(__dirname, '../package.json'), 'utf-8')
  );
  console.log(`Accessibility Test Framework v${pkg.version}`);
}

async function main(): Promise<void> {
  const args = parseArgs();

  if (args.help) {
    showHelp();
    process.exit(0);
  }

  if (args.version) {
    showVersion();
    process.exit(0);
  }

  try {
    let result: TestResult | undefined;
    const logger = createLogger(
      args.verbose ? LogLevel.DEBUG : LogLevel.INFO,
      './a11y-test.log'
    );

    logger.info('Starting Accessibility Test Framework');

    // Validate WCAG level if provided
    const wcagLevel = args.wcagLevel ? (Object.values(WCAGLevel).includes(args.wcagLevel as WCAGLevel) ? (args.wcagLevel as WCAGLevel) : undefined) : undefined;

    const runner = createTestRunner({
      configPath: args.config,
      wcagLevel: wcagLevel,
      verbose: args.verbose,
    });

    await runner.initialize();

    if (args.url) {
      logger.info(`Scanning URL: ${args.url}`);
      const result = await runner.scanURL(args.url);
      logger.info('Scan completed', { result: result, violations: result.totalViolations });
      console.log(`\n✓ Scan completed`);
      // console.log(`  Score: ${result.score}/100`);
      console.log(`  Violations: ${result.totalViolations}`);
      console.log(`  Status: ${result.passed ? 'PASSED' : 'FAILED'}`);
    } else {
      logger.info('No URL specified. Using test files instead.');
      console.log('Run with --url <url> to scan a specific website');
    }

    await runner.cleanup();
    process.exit(result?.passed ? 0 : 1);
  } catch (error) {
    console.error('Error:', (error as Error).message);
    process.exit(1);
  }
}

main().catch((error) => {
  console.error('Fatal error:', error);
  process.exit(1);
});
