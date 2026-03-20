# Accessibility Test Framework

A comprehensive TypeScript-based accessibility testing framework with full WCAG 2.1 AA/AAA compliance checking, DOM scanning, detailed reporting, and CI/CD integration.

## Features

✨ **Core Features**
- **TypeScript-based test runner** with robust error handling
- **MCP client** for accessibility server communication
- **WCAG 2.1 AA/AAA compliance** checking and validation
- **Automated DOM scanning** with comprehensive violation detection
- **Detailed reporting** with remediation suggestions (JSON, HTML, CSV, JUnit)
- **Jest and Mocha** test framework integration
- **CI/CD pipeline** templates (GitHub Actions, GitLab CI)
- **Configuration system** supporting JSON and YAML files
- **Extensible plugin architecture** for custom integrations
- **Comprehensive logging** with multiple output levels

## Installation

```bash
npm install --save-dev accessibility-test-framework
```

Or clone the repository:

```bash
git clone https://github.com/yourusername/accessibility-test-framework.git
cd accessibility-test-framework
npm install
npm run build
```

## Quick Start

### Basic Usage with Jest

```typescript
import { createJestAccessibilityTest } from 'accessibility-test-framework/jest';

describe('Accessibility Tests', () => {
  const tester = createJestAccessibilityTest();

  beforeAll(async () => {
    await tester.beforeAll();
  });

  afterAll(async () => {
    await tester.afterAll();
  });

  it('should have no accessibility violations', async () => {
    const html = '<html><body><h1>Welcome</h1></body></html>';
    const result = await tester.testHTML(html);
    expect(result).toPassAccessibility();
  });
});
```

### Basic Usage with Mocha

```typescript
import { createMochaAccessibilityTest, accessibilityAssert } from 'accessibility-test-framework/mocha';

describe('Accessibility Tests', function() {
  const tester = createMochaAccessibilityTest();

  before(async () => {
    await tester.beforeAll();
  });

  after(async () => {
    await tester.afterAll();
  });

  it('should have no accessibility violations', async function() {
    const html = '<html><body><h1>Welcome</h1></body></html>';
    const result = await tester.testHTML(html);
    accessibilityAssert.passed(result);
  });
});
```

## Configuration

### Creating a Configuration File

Create `a11y.config.json` in your project root:

```json
{
  "projectName": "my-app",
  "wcagLevel": "AA",
  "testFramework": "jest",
  "scanner": {
    "options": {
      "checkImages": true,
      "checkForms": true,
      "checkHeadings": true,
      "checkKeyboard": true,
      "checkLabels": true,
      "checkARIA": true
    }
  },
  "reporting": {
    "format": ["json", "html"],
    "outputDir": "./a11y-reports"
  },
  "logging": {
    "level": "info"
  },
  "ci": {
    "enabled": true,
    "failThreshold": 70
  }
}
```

Or use YAML format (`a11y.config.yml`):

```yaml
projectName: my-app
wcagLevel: AA
testFramework: jest

scanner:
  options:
    checkImages: true
    checkForms: true
    checkHeadings: true
    checkKeyboard: true
    checkLabels: true
    checkARIA: true

reporting:
  format:
    - json
    - html
  outputDir: ./a11y-reports

logging:
  level: info

ci:
  enabled: true
  failThreshold: 70
```

## WCAG Compliance Levels

The framework supports all WCAG 2.1 compliance levels:

- **Level A**: Basic accessibility features
- **Level AA**: Enhanced accessibility (recommended)
- **Level AAA**: Maximum accessibility

Configure via `wcagLevel` in your config file or pass as option:

```typescript
const tester = createJestAccessibilityTest({
  wcagLevel: 'AAA'
});
```

## Scanning Options

Control which accessibility checks to run:

```typescript
const options = {
  checkImages: true,      // Alt text validation
  checkForms: true,       // Form label association
  checkHeadings: true,    // Heading hierarchy
  checkKeyboard: true,    // Keyboard navigation
  checkLabels: true,      // Label associations
  checkARIA: true,        // ARIA attribute validation
  checkContrast: false,   // Color contrast (requires special setup)
  includeHidden: false,   // Include hidden elements
  customRules: [          // Custom rule functions
    (doc) => { /* return violations */ }
  ]
};
```

## Reporting

### Generate Multiple Report Formats

The framework automatically generates reports in configured formats:

```typescript
const result = await tester.testHTML(html);
// Reports generated in a11y-reports/:
// - accessibility-report-*.json
// - accessibility-report-*.html
// - accessibility-report-*.csv
// - accessibility-report-*.xml (JUnit format)
```

### Report Contents

Each report includes:
- **Summary**: Total violations by severity
- **Compliance Score**: 0-100 accessibility score
- **Violations**: Detailed list with:
  - WCAG criterion
  - Severity level
  - Affected elements
  - Remediation suggestions
- **Recommendations**: Prioritized fixes

## Plugin System

Create custom plugins to extend functionality:

```typescript
import { BasePlugin, PluginContext } from 'accessibility-test-framework/plugins';

class MyPlugin extends BasePlugin {
  name = 'my-plugin';
  version = '1.0.0';

  async init(context: PluginContext): Promise<void> {
    context.logger.info('Plugin initialized');
  }

  onViolationDetected(violation: Violation): void {
    // Handle violation
  }

  async onReportGenerated(report: any): Promise<void> {
    // Handle report
  }

  async destroy(): Promise<void> {
    // Cleanup
  }
}
```

Register plugins in configuration:

```json
{
  "plugins": [
    {
      "name": "my-plugin",
      "path": "./plugins/my-plugin.ts",
      "config": {
        "setting": "value"
      }
    }
  ]
}
```

Example plugins included:
- **slack-reporter**: Send results to Slack
- **metrics-tracker**: Track compliance metrics over time

## MCP (Model Context Protocol) Integration

Enable MCP for server-based scanning:

```json
{
  "mcp": {
    "enabled": true,
    "url": "http://localhost:3000",
    "timeout": 30000,
    "retries": 3
  }
}
```

Usage:

```typescript
const result = await tester.testURL('https://slalom.com');
```

## CI/CD Integration

### GitHub Actions

Use the included workflow template:

```yaml
# .github/workflows/accessibility-tests.yml
name: Accessibility Tests
on: [push, pull_request]

jobs:
  accessibility:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      - run: npm install
      - run: npm run build
      - run: npm run test:a11y
      - uses: actions/upload-artifact@v3
        with:
          name: a11y-reports
          path: a11y-reports/
```

### GitLab CI

Use the included `.gitlab-ci.yml` template:

```yaml
stages:
  - test
  - report

test:a11y:
  stage: test
  script:
    - npm install
    - npm run build
    - npm run test:a11y
  artifacts:
    paths:
      - a11y-reports/
```

## CLI Usage

Run tests from command line:

```bash
# Run with default configuration
npm run test:a11y

# Specify configuration file
npm run test:a11y -- --config a11y.config.json

# Set WCAG level
npm run test:a11y -- --wcagLevel AAA

# Enable verbose logging
npm run test:a11y -- --verbose

# Specify output directory
npm run test:a11y -- --output ./reports
```

## Using the Accessibility Agent

This repository includes task-specific agent instructions for accessibility work in `tests/AGENTS.md`.

Use the accessibility agent when you want help with:
- Running the accessibility workflow end to end
- Diagnosing failing accessibility or integration tests
- Fixing ARIA, semantic HTML, landmark, keyboard, or `data-testid` issues
- Verifying MCP server setup before URL-based scans

Expected agent behavior:
- It should acknowledge that the instructions were loaded by saying **Accessibility Agent Used**
- It should start the MCP server before running accessibility scans
- It should run unit tests before scanning a target URL
- It should analyze failures by identifying the exact error, root cause, fix, and verification step

Recommended workflow:

```bash
# 1. Start the MCP bridge
npm run mcp:server

# 2. Run unit tests
npm run test:mocha

# Optional: run the full unit suite
npm test

# 3. Run the accessibility scan
npm run test:a11y -- --config a11y.config.json --url https://www.slalom.com/ca/en
```

If a unit test fails, fix that issue before running the URL scan. If the failure is in the MCP bridge or shared workflow logic, escalate to the root agent instructions in `.github/workflows/AGENTS.md`.

## API Reference

### AccessibilityTestRunner

```typescript
const runner = createTestRunner({
  configPath: './a11y.config.json',
  wcagLevel: 'AA',
  verbose: true,
  logFile: './logs/a11y.log'
});

await runner.initialize();
const result = await runner.scanDOM(html, 'http://slalom.com');
await runner.cleanup();
```

### Test Result Object

```typescript
{
  passed: boolean;
  score: number;           // 0-100
  totalViolations: number;
  details: {
    timestamp: string;
    violations: Violation[];
    recommendations: string[];
    summary: {
      critical: number;
      serious: number;
      moderate: number;
      minor: number;
      compliance: number;  // Percentage
    }
  }
}
```

### Violation Object

```typescript
{
  id: string;
  criterionId: string;     // WCAG criterion (e.g., "1.1.1")
  level: 'A' | 'AA' | 'AAA';
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  message: string;
  elements: string[];      // CSS selectors
  remediation?: {
    criterion: string;
    techniques: string[];
    examples: string[];
  }
}
```

## Checking for Violations

### Jest Matchers

```typescript
import { expectAccessibility } from 'accessibility-test-framework/jest';

expectAccessibility();

expect(result).toPassAccessibility();
expect(result).toHaveAccessibilityViolations(5);
```

### Mocha Assertions

```typescript
import { accessibilityAssert } from 'accessibility-test-framework/mocha';

accessibilityAssert.passed(result);
accessibilityAssert.violationCount(result, 5);
accessibilityAssert.hasViolation(result, '1.1.1');
accessibilityAssert.scoreAboveThreshold(result, 70);
accessibilityAssert.scoreBelowThreshold(result, 50);
```

## WCAG Criteria Supported

### Level A (Critical)
- 1.1.1 Non-text Content
- 1.3.1 Info and Relationships
- 1.4.1 Use of Color
- 2.1.1 Keyboard
- 2.4.1 Bypass Blocks

### Level AA (Serious)
- 1.4.3 Contrast (Minimum)
- 2.4.3 Focus Order
- 3.1.1 Language of Page
- 3.2.1 On Focus
- 3.3.1 Error Identification

### Level AAA (Moderate)
- 1.4.6 Contrast (Enhanced)
- 2.4.8 Location
- 3.1.5 Reading Level

## Logging

Configure logging in your config:

```json
{
  "logging": {
    "level": "debug",  // debug, info, warn, error
    "file": "./logs/a11y.log"
  }
}
```

Access logs programmatically:

```typescript
const runner = createTestRunner();
const logger = runner.getLogger();
const logs = logger.getLogs();
```

## Error Handling

The framework provides custom error types:

```typescript
import {
  AccessibilityError,
  ConfigurationError,
  MCPError,
  ScannerError,
  ValidationError
} from 'accessibility-test-framework';

try {
  await runner.scanDOM(html);
} catch (error) {
  if (error instanceof ScannerError) {
    console.error('Scanning failed:', error.message);
  }
}
```

## Performance Tips

1. **Disable unnecessary checks** in scanner options
2. **Use WCAG Level A** for quicker initial testing
3. **Cache DOM scans** if testing same content multiple times
4. **Run tests in parallel** with Jest workers
5. **Consider MCP server** for large-scale scanning

## Examples

See the `tests/` directory for complete examples:
- `jest.test.ts`: Jest integration examples
- `mocha.test.ts`: Mocha integration examples

## Scripts

```bash
npm run build              # Compile TypeScript
npm run clean              # Remove build artifacts
npm run test               # Run all tests
npm run test:jest          # Run Jest tests
npm run test:mocha         # Run Mocha tests
npm run test:coverage      # Generate coverage report
npm run test:watch         # Watch and rerun tests
npm run lint               # Lint with ESLint
npm run format             # Format with Prettier
npm run typecheck          # Check types only
npm run dev                # Run in development mode
npm run docs               # Generate documentation
```

## Contributing

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit changes (`git commit -m 'Add amazing feature'`)
4. Push to branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the LICENSE file for details.

## Support

- 📖 [Documentation](https://github.com/yourusername/accessibility-test-framework/wiki)
- 🐛 [Bug Reports](https://github.com/yourusername/accessibility-test-framework/issues)
- 💬 [Discussions](https://github.com/yourusername/accessibility-test-framework/discussions)

## Changelog

See [CHANGELOG.md](CHANGELOG.md) for version history and updates.

## Acknowledgments

- WCAG 2.1 guidelines and techniques
- Axe-core accessibility libraries
- Jest and Mocha testing communities
- Contributions from accessibility experts

---

**Making the web accessible for everyone**™

Built with ❤️ for accessibility
