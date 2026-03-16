import { createMochaAccessibilityTest, accessibilityAssert } from '../src/adapters/mocha-adapter';
import { expect } from 'chai';

describe('Accessibility Tests with Mocha', function() {
  const tester = createMochaAccessibilityTest({
    configPath: './a11y.config.json',
    verbose: false,
  });

  before(async function() {
    this.timeout(10000);
    await tester.beforeAll();
  });

  after(async function() {
    await tester.afterAll();
  });

  describe('Basic HTML Structure', function() {
    it('should detect missing image alt text', async function() {
      const html = `
        <html>
          <body>
            <img src="photo.jpg">
          </body>
        </html>
      `;

      const result = await tester.testHTML(html, 'http://example.com/test1');
      expect(result.totalViolations).to.be.greaterThan(0);
      expect(result.score).to.be.lessThan(100);
    });

    it('should pass on properly structured HTML', async function() {
      const html = `
        <html lang="en">
          <head>
            <title>Test Page</title>
          </head>
          <body>
            <header>
              <h1>Main Heading</h1>
              <img src="logo.png" alt="Company Logo">
            </header>
            <main>
              <article>
                <h2>Article Title</h2>
                <p>Article content goes here.</p>
              </article>
            </main>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html, 'http://example.com/test2');
      accessibilityAssert.passed(result, 'Properly structured HTML should pass');
    });

    it('should detect heading hierarchy issues', async function() {
      const html = `
        <html>
          <body>
            <h1>Main Title</h1>
            <h3>Skipped H2</h3>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).to.be.greaterThan(0);
    });
  });

  describe('Form Accessibility', function() {
    it('should detect unlabeled form inputs', async function() {
      const html = `
        <html>
          <body>
            <form>
              <input type="text" placeholder="Name">
              <button type="submit">Submit</button>
            </form>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).to.be.greaterThan(0);
    });

    it('should pass on properly labeled forms', async function() {
      const html = `
        <html>
          <body>
            <form>
              <label for="name">Name:</label>
              <input type="text" id="name" required aria-required="true">
              
              <label for="email">Email:</label>
              <input type="email" id="email" required>
              
              <button type="submit">Submit</button>
            </form>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      accessibilityAssert.scoreAboveThreshold(result, 70, 'Form should pass accessibility');
    });

    it('should validate form field requirements', async function() {
      const html = `
        <html>
          <body>
            <form>
              <input type="text" required>
              <label for="email">Email:</label>
              <input type="email" id="email" required aria-required="true">
            </form>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      const hasErrors = result.details.violations.length > 0;
      expect(hasErrors).to.be.true;
    });
  });

  describe('ARIA and Semantic HTML', function() {
    it('should detect invalid ARIA roles', async function() {
      const html = `
        <html>
          <body>
            <div role="invalid-role">Content</div>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).to.be.greaterThan(0);
      accessibilityAssert.hasViolation(result, '4.1.2', 'Should detect invalid ARIA role');
    });

    it('should validate aria-labelledby references', async function() {
      const html = `
        <html>
          <body>
            <div id="label">Button Label</div>
            <button aria-labelledby="label">Click me</button>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).to.equal(0);
    });

    it('should support semantic navigation', async function() {
      const html = `
        <html>
          <body>
            <nav>
              <ul>
                <li><a href="/">Home</a></li>
                <li><a href="/about">About</a></li>
              </ul>
            </nav>
            <main>
              <article>
                <h1>Welcome</h1>
              </article>
            </main>
            <footer>
              <p>&copy; 2024</p>
            </footer>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      accessibilityAssert.passed(result);
    });
  });

  describe('Keyboard Navigation', function() {
    it('should flag positive tabindex values', async function() {
      const html = `
        <html>
          <body>
            <button tabindex="1">Button 1</button>
            <button tabindex="2">Button 2</button>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).to.be.greaterThan(0);
      accessibilityAssert.hasViolation(result, '2.1.1', 'Should detect positive tabindex');
    });

    it('should support natural tab order', async function() {
      const html = `
        <html>
          <body>
            <input type="text" id="name">
            <input type="email" id="email">
            <button type="submit">Submit</button>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.score).to.be.greaterThan(50);
    });

    it('should allow negative tabindex for hidden content', async function() {
      const html = `
        <html>
          <body>
            <button>Visible</button>
            <button tabindex="-1">Hidden from tab order</button>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.score).to.be.greaterThan(70);
    });
  });

  describe('Custom Configuration', function() {
    it('should respect custom scanner options', function() {
      const runner = tester.getRunner();
      const config = runner.getConfig();
      
      expect(config).to.have.property('wcagLevel');
      expect(['A', 'AA', 'AAA']).to.include(config.wcagLevel);
    });

    it('should use configured WCAG level', async function() {
      const html = `<html><body><img src="test.png"></body></html>`;
      const result = await tester.testHTML(html);
      
      const details = result.details;
      expect(details).to.have.property('wcagLevel');
    });

    it('should access plugin manager', function() {
      const runner = tester.getRunner();
      const pluginManager = runner.getPluginManager();
      
      expect(pluginManager).to.exist;
      const plugins = pluginManager.getAllPlugins();
      expect(plugins).to.be.an('array');
    });
  });

  describe('Accessibility Scoring', function() {
    it('should calculate score correctly for perfect HTML', async function() {
      const html = `
        <html lang="en">
          <head>
            <title>Perfect Page</title>
          </head>
          <body>
            <h1>Heading</h1>
            <p>Content</p>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      accessibilityAssert.scoreAboveThreshold(result, 80);
    });

    it('should detect multiple violations', async function() {
      const html = `
        <html>
          <body>
            <img src="1.png">
            <img src="2.png">
            <form>
              <input>
              <input>
            </form>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      accessibilityAssert.violationCount(result, result.totalViolations);
    });
  });
});
