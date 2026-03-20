# Accessibility Test Framework

A comprehensive accessibility testing framework with WCAG 2.1 compliance checking.

## Getting Started

1. **Install Dependencies**
   ```bash
   npm install
   ```

2. **Build the Project**
   ```bash
   npm run build
   ```

3. **Run Tests**
   ```bash
   npm test
   ```

4. **View Example Reports**
   Check the `a11y-reports/` directory after running tests

## Project Structure

- `src/`
  - `core/` - Test runner and main orchestration
  - `mcp/` - MCP client for server communication
  - `wcag/` - WCAG compliance checking
  - `scanner/` - DOM scanning and violation detection
  - `reporting/` - Report generation (HTML, JSON, CSV, JUnit)
  - `config/` - Configuration loading and validation
  - `plugins/` - Plugin system and management
  - `utils/` - Logger, error handling, utilities
  - `adapters/` - Jest and Mocha integration
  - `cli.ts` - Command-line interface

- `tests/` - Example test files
- `plugins/` - Example plugins
- `.github/workflows/` - GitHub Actions CI/CD
- `a11y.config.*.json` - Example configurations
- `scripts/` - Utility scripts

## Quick Commands

```bash
npm run build              # Build TypeScript
npm run test               # Run all tests
npm run test:a11y          # Run accessibility tests
npm run test:watch         # Watch mode
npm run clean              # Remove build output
npm run lint               # Lint code
npm run format             # Format code
```

## Configuration

See `a11y.config.example.json` and `a11y.config.example.yml` for configuration examples.

## Learn More

- Read [README.md](README.md) for full documentation
- Accessibility agent usage: [README.md#using-the-accessibility-agent](README.md#using-the-accessibility-agent)
- Check [tests/](tests/) for usage examples
- Accessibility agent instructions: [tests/AGENTS.md](tests/AGENTS.md)
- View [plugins/](plugins/) for plugin examples
- See [.github/workflows/](.github/workflows/) for CI/CD setup
