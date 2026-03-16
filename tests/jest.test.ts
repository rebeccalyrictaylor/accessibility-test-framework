import { createJestAccessibilityTest, expectAccessibility } from '../src/adapters/jest-adapter';

describe('Accessibility Tests with Jest', () => {
  const tester = createJestAccessibilityTest({
    configPath: './a11y.config.json',
    verbose: true,
  });

  beforeAll(async () => {
    expectAccessibility();
    await tester.beforeAll();
  });

  afterAll(async () => {
    await tester.afterAll();
  });

  describe('Basic HTML Structure', () => {
    it('should detect missing image alt text', async () => {
      const html = `
        <html>
          <body>
            <img src="photo.jpg">
          </body>
        </html>
      `;

      const result = await tester.testHTML(html, 'http://example.com/test1');
      expect(result.totalViolations).toBeGreaterThan(0);
      expect(result.score).toBeLessThan(100);
    });

    it('should pass on properly structured HTML', async () => {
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
      expect(result).toPassAccessibility();
    });

    it('should detect heading hierarchy issues', async () => {
      const html = `
        <html>
          <body>
            <h1>Main Title</h1>
            <h3>Skipped H2</h3>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).toBeGreaterThan(0);
    });
  });

  describe('Form Accessibility', () => {
    it('should detect unlabeled form inputs', async () => {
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
      expect(result.totalViolations).toBeGreaterThan(0);
    });

    it('should pass on properly labeled forms', async () => {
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
      expect(result.score).toBeGreaterThan(70);
    });
  });

  describe('ARIA and Semantic HTML', () => {
    it('should detect invalid ARIA roles', async () => {
      const html = `
        <html>
          <body>
            <div role="invalid-role">Content</div>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).toBeGreaterThan(0);
    });

    it('should validate aria-labelledby references', async () => {
      const html = `
        <html>
          <body>
            <div aria-labelledby="non-existent">Content</div>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).toBeGreaterThan(0);
    });

    it('should support semantic navigation', async () => {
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
      expect(result).toPassAccessibility();
    });
  });

  describe('Keyboard Navigation', () => {
    it('should flag positive tabindex values', async () => {
      const html = `
        <html>
          <body>
            <button tabindex="1">Button 1</button>
            <button tabindex="2">Button 2</button>
          </body>
        </html>
      `;

      const result = await tester.testHTML(html);
      expect(result.totalViolations).toBeGreaterThan(0);
    });

    it('should support natural tab order', async () => {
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
      expect(result.score).toBeGreaterThan(50);
    });
  });

  describe('Custom Configuration', () => {
    it('should respect custom scanner options', async () => {
      const runner = tester.getRunner();
      const config = runner.getConfig();
      
      expect(config.wcagLevel).toBeDefined();
      expect(['A', 'AA', 'AAA']).toContain(config.wcagLevel);
    });

    it('should use configured WCAG level', async () => {
      const html = `<html><body><img src="test.png"></body></html>`;
      const result = await tester.testHTML(html);
      
      const details = result.details;
      expect(details.wcagLevel).toBeDefined();
    });
  });
});
