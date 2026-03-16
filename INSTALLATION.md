# Installation & Usage Guide

## System Requirements

- Node.js 16+
- npm 8+
- TypeScript 5.0+

## Installation

### From Local Directory

```bash
cd ~/accessibility-test-framework
npm install
npm run build
```

### Using as a Package

Once your project is ready:

```bash
npm install accessibility-test-framework
```

## Initial Setup

### 1. Create Configuration File

Create `a11y.config.json` in your project:

```json
{
  "projectName": "my-project",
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
    "outputDir": "./accessibility-reports"
  },
  "ci": {
    "enabled": true,
    "failThreshold": 70
  }
}
```

### 2. Create Test File

Create `tests/accessibility.test.ts`:

```typescript
import { createJestAccessibilityTest, expectAccessibility } from 'accessibility-test-framework/jest';

describe('Accessibility Tests', () => {
  const tester = createJestAccessibilityTest();

  beforeAll(async () => {
    expectAccessibility();
    await tester.beforeAll();
  });

  afterAll(async () => {
    await tester.afterAll();
  });

  it('should pass accessibility check', async () => {
    const html = `
      <html lang="en">
        <head><title>Test</title></head>
        <body>
          <h1>Welcome</h1>
          <p>Content</p>
        </body>
      </html>
    `;
    
    const result = await tester.testHTML(html);
    expect(result).toPassAccessibility();
  });
});
```

### 3. Update package.json Scripts

```json
{
  "scripts": {
    "test": "jest",
    "test:a11y": "jest tests/accessibility.test.ts"
  }
}
```

### 4. Run Tests

```bash
npm run test:a11y
```

## Common Workflows

### Testing Static HTML

```typescript
const html = fs.readFileSync('page.html', 'utf-8');
const result = await tester.testHTML(html, 'http://mysite.com');

console.log(`Score: ${result.score}/100`);
console.log(`Violations: ${result.totalViolations}`);
```

### Testing with Custom Configurations

```typescript
const tester = createJestAccessibilityTest({
  configPath: './custom-config.json',
  wcagLevel: 'AAA',
  verbose: true
});
```

### Checking Specific Violations

```typescript
const result = await tester.testHTML(html);

// Check for specific criterion
const has1_1_1 = result.details.violations.some(v => v.criterionId === '1.1.1');

// Check severity
const hasCritical = result.details.summary.critical > 0;

// Check score threshold
expect(result.score).toBeGreaterThan(80);
```

### Using Custom Rules

```typescript
const result = await tester.testHTML(html, null, {
  customRules: [
    (doc) => {
      // Custom validation logic
      const violations = [];
      // ... check and add violations
      return violations;
    }
  ]
});
```

### Generating Reports

Reports are automatically generated when tests run. Check:

```bash
ls -la a11y-reports/
# accessibility-report-*.json
# accessibility-report-*.html
# accessibility-report-*.csv
# accessibility-report-*.xml
```

## GitHub Actions Integration

Create `.github/workflows/accessibility.yml`:

```yaml
name: Accessibility Tests
on: [push, pull_request]

jobs:
  a11y:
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
        if: always()
        with:
          name: a11y-reports
          path: a11y-reports/
```

## Troubleshooting

### Build Errors

```bash
# Clean and rebuild
npm run clean
npm run build

# Type check only
npm run typecheck
```

### Test Failures

```bash
# Run with verbose logging
npm run test:a11y -- --verbose

# Check logs
cat a11y-test.log
```

### Configuration Issues

```bash
# Validate configuration
node -e "const c = require('./src/config/config-loader').createConfigLoader(); c.loadConfig('./a11y.config.json')"
```

## Migrating from Other Tools

### From axe-core

```typescript
// Before (axe-core)
const results = await axe.run();

// After (this framework)
const result = await tester.testHTML(html);
```

This framework provides:
- ✨ Integrated reporting
- ✨ WCAG compliance checking
- ✨ Remediation suggestions
- ✨ Plugin system
- ✨ CI/CD templates

### From other accessibility tools

This framework provides a more complete solution with:
- WCAG 2.1 AA/AAA support
- Jest/Mocha integration
- Custom remediation
- Plugin extensibility
- HTML/CSV/XML reporting

## Performance Optimization

### For Large-Scale Testing

1. **Disable unnecessary checks**
   ```json
   {
     "scanner": {
       "options": {
         "checkContrast": false,
         "checkImages": true
       }
     }
   }
   ```

2. **Use WCAG Level A for baseline**
   ```json
   { "wcagLevel": "A" }
   ```

3. **Run in parallel** (Jest)
   ```bash
   npm run test:a11y -- --maxWorkers=4
   ```

4. **Filter tests**
   ```bash
   npm run test:a11y -- --testNamePattern="forms"
   ```

## Monitoring & Metrics

With the Metrics Tracker plugin:

```json
{
  "plugins": [
    {
      "name": "metrics-tracker",
      "path": "./plugins/metrics-tracker.ts"
    }
  ]
}
```

This tracks:
- Accessibility scores over time
- Violation trends
- Compliance improvements
- Historical data

## Getting Help

1. **Check README.md** - Full documentation
2. **Review tests/** - Working examples
3. **Check plugin/** - Integration examples
4. **View logs** - Detailed error messages
5. **Run with --verbose** - Detailed output

## Advanced Usage

### Custom Plugin Development

```typescript
import { BasePlugin } from 'accessibility-test-framework/plugins';

export class MyPlugin extends BasePlugin {
  name = 'my-plugin';
  version = '1.0.0';

  async init(context) {
    // Initialize
  }

  onViolationDetected(violation) {
    // Handle each violation
  }

  async onReportGenerated(report) {
    // Handle report
  }
}
```

### Building a Test Suite

```typescript
describe('Site Accessibility', () => {
  describe('Homepage', () => {
    it('passes accessibility', async () => {
      const html = await fetch('/').then(r => r.text());
      const result = await tester.testHTML(html, '/');
      expect(result).toPassAccessibility();
    });
  });

  describe('Forms', () => {
    it('form page passes WCAG AA', async () => {
      const html = await fetch('/forms').then(r => r.text());
      const result = await tester.testHTML(html, '/forms');
      expect(result.score).toBeGreaterThan(80);
    });
  });
});
```

## Next Steps

1. ✅ Install dependencies
2. ✅ Create configuration
3. ✅ Write first test
4. ✅ Review reports
5. ✅ Integrate with CI/CD
6. ✅ Create plugins
7. ✅ Monitor metrics
8. ✅ Deploy to production

---

Happy testing! Make the web accessible for everyone. 🎉
