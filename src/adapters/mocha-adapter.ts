import { AccessibilityTestRunner, TestResult } from '../core/test-runner';
import { RunnerOptions } from '../core/test-runner';

/**
 * Mocha Test Integration
 * 
 * Usage in your test file:
 * ```typescript
 * import { createMochaAccessibilityTest } from '@accessibility-test-framework/mocha';
 * 
 * describe('Accessibility Tests', function() {
 *   const tester = createMochaAccessibilityTest();
 *   
 *   before(async () => {
 *     await tester.beforeAll();
 *   });
 *   
 *   after(async () => {
 *     await tester.afterAll();
 *   });
 *   
 *   it('should have no accessibility violations', async function() {
 *     await tester.testHTML('<html>...</html>', 'http://example.com');
 *   });
 * });
 * ```
 */

export class MochaAccessibilityTest {
  private runner: AccessibilityTestRunner;

  constructor(options?: RunnerOptions) {
    this.runner = new AccessibilityTestRunner(options);
  }

  async beforeAll(): Promise<void> {
    await this.runner.initialize();
  }

  async afterAll(): Promise<void> {
    await this.runner.cleanup();
  }

  beforeEach(): void {
    // Hook for per-test setup if needed
  }

  afterEach(): void {
    // Hook for per-test cleanup if needed
  }

  async testHTML(html: string, url?: string): Promise<TestResult> {
    const result = await this.runner.scanDOM(html, url);
    
    if (!result.passed) {
      const error = new Error(
        `Accessibility test failed. Score: ${result.score}/100. ` +
        `Violations: ${result.totalViolations}`
      );
      throw error;
    }
    
    return result;
  }

  async testURL(url: string): Promise<TestResult> {
    const result = await this.runner.scanURL(url);
    
    if (!result.passed) {
      const error = new Error(
        `Accessibility test failed for ${url}. Score: ${result.score}/100. ` +
        `Violations: ${result.totalViolations}`
      );
      throw error;
    }
    
    return result;
  }

  expect(condition: boolean, message: string): void {
    if (!condition) {
      throw new AssertionError(message);
    }
  }

  getRunner(): AccessibilityTestRunner {
    return this.runner;
  }
}

class AssertionError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'AssertionError';
  }
}

export const createMochaAccessibilityTest = (options?: RunnerOptions): MochaAccessibilityTest => {
  return new MochaAccessibilityTest(options);
};

// Mocha assertions/matchers helper
export const accessibilityAssert = {
  passed(result: TestResult, message?: string): void {
    if (!result.passed) {
      throw new AssertionError(
        message || `Accessibility test failed. Score: ${result.score}/100`
      );
    }
  },

  violationCount(result: TestResult, expectedCount: number, message?: string): void {
    if (result.totalViolations !== expectedCount) {
      throw new AssertionError(
        message ||
        `Expected ${expectedCount} violations but found ${result.totalViolations}`
      );
    }
  },

  hasViolation(result: TestResult, criterionId: string, message?: string): void {
    const hasViolation = result.details.violations.some(
      (v: any) => v.criterionId === criterionId
    );
    
    if (!hasViolation) {
      throw new AssertionError(
        message || `Expected violation for criterion ${criterionId}`
      );
    }
  },

  scoreBelowThreshold(result: TestResult, threshold: number, message?: string): void {
    if (result.score >= threshold) {
      throw new AssertionError(
        message || `Expected score below ${threshold} but got ${result.score}`
      );
    }
  },

  scoreAboveThreshold(result: TestResult, threshold: number, message?: string): void {
    if (result.score < threshold) {
      throw new AssertionError(
        message || `Expected score above ${threshold} but got ${result.score}`
      );
    }
  },
};
