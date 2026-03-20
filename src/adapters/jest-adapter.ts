import { AccessibilityTestRunner, TestResult } from '../core/test-runner';
import { RunnerOptions } from '../core/test-runner';

/**
 * Jest Test Integration
 * 
 * Usage in your test file:
 * ```typescript
 * import { createJestAccessibilityTest } from '@accessibility-test-framework/jest';
 * 
 * describe('Accessibility Tests', () => {
 *   const tester = createJestAccessibilityTest();
 *   
 *   it('should have no accessibility violations', async () => {
 *     await tester.testHTML('<html>...</html>', 'http://slalom.com');
 *   });
 * });
 * ```
 */

export class JestAccessibilityTest {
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

  async testHTML(html: string, url?: string): Promise<TestResult> {
    const result = await this.runner.scanDOM(html, url);
    
    // Throw error if violations found
    if (!result.passed) {
      throw new Error(
        `Accessibility test failed. Score: ${result.score}/100. ` +
        `Violations: ${result.totalViolations}`
      );
    }
    
    return result;
  }

  async testURL(url: string): Promise<TestResult> {
    const result = await this.runner.scanURL(url);
    
    if (!result.passed) {
      throw new Error(
        `Accessibility test failed for ${url}. Score: ${result.score}/100. ` +
        `Violations: ${result.totalViolations}`
      );
    }
    
    return result;
  }

  setExpectation(property: string, value: unknown): void {
    const config = this.runner.getConfig() as Record<string, any>;
    expect(config[property]).toBe(value);
  }

  getRunner(): AccessibilityTestRunner {
    return this.runner;
  }
}

/**
 * Factory function to create a JestAccessibilityTest
 * @param options - Runner options
 * @returns New JestAccessibilityTest instance
 */
export const createJestAccessibilityTest = (options?: RunnerOptions): JestAccessibilityTest => {
  return new JestAccessibilityTest(options);
};

// Jest matcher extensions
declare global {
  namespace jest {
    interface Matchers<R> {
      toPassAccessibility(): R;
      toHaveAccessibilityViolations(count: number): R;
    }
  }
}

export const expectAccessibility = () => {
  expect.extend({
    toPassAccessibility(result: TestResult) {
      const pass = result.passed;
      
      return {
        pass,
        message: () =>
          pass
            ? 'Expected test to fail, but it passed'
            : `Accessibility test failed. Score: ${result.score}/100`,
      };
    },

    toHaveAccessibilityViolations(result: TestResult, expectedCount: number) {
      const actualCount = result.totalViolations;
      const pass = actualCount === expectedCount;

      return {
        pass,
        message: () =>
          pass
            ? `Expected violations not to equal ${expectedCount}`
            : `Expected ${expectedCount} violations, but found ${actualCount}`,
      };
    },
  });
};
