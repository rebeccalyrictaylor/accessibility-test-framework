# A11y MCP Server Setup Guide

This guide explains how to set up and run the A11y MCP Server with your accessibility test framework.

## What is A11y MCP?

[A11y MCP](https://github.com/ronantakizawa/a11ymcp) is an MCP (Model Context Protocol) server that provides accessibility testing using:
- **Axe-core**: Industry-leading accessibility testing engine
- **Puppeteer**: Headless browser automation
- **WCAG 2.0/2.1/2.2** compliance checking

## Installation

### Option 1: Install Globally (Recommended)

```bash
# Install the A11y MCP server globally
npm run mcp:install

# Or manually
npm install -g a11y-mcp-server
```

### Option 2: Install Locally

```bash
npm install --save-dev a11y-mcp-server
```

Then update the bridge script to use the local installation:
```bash
npx a11y-mcp-server
```

## Running the MCP Server

For agent-driven accessibility workflows, see [README.md#using-the-accessibility-agent](README.md#using-the-accessibility-agent) and [tests/AGENTS.md](tests/AGENTS.md).

### Start the HTTP Bridge Server

The framework includes a bridge that exposes the A11y MCP server over HTTP so the framework can communicate with it:

```bash
npm run mcp:server
```

This will:
1. Start the A11y MCP server process
2. Listen on `http://localhost:3000`
3. Forward requests between HTTP and the MCP server

**In a separate terminal**, run your accessibility tests:
```bash
npm run test:a11y -- --url https://slalom.com
```

### Or, Run Everything Together (Development)

In one terminal, start the server:
```bash
npm run mcp:server
```

In another terminal, run tests:
```bash
npm run test:a11y -- --url https://example.com --output ./reports
```

## Configuration

The framework is pre-configured to use the A11y MCP server in `a11y.config.json`:

```json
{
  "mcp": {
    "enabled": true,
    "url": "http://localhost:3000",
    "timeout": 30000,
    "retries": 3,
    "wcagTags": ["wcag21aa"],
    "viewportWidth": 1280,
    "viewportHeight": 800
  }
}
```

### Configuration Options

| Option | Type | Description |
|--------|------|-------------|
| `enabled` | boolean | Enable/disable MCP server |
| `url` | string | MCP server HTTP endpoint (default: `http://localhost:3000`) |
| `timeout` | number | Request timeout in ms (default: 30000) |
| `retries` | number | Retry attempts (default: 3) |
| `wcagTags` | array | WCAG standards to check (e.g., `["wcag21aa"]`) |
| `viewportWidth` | number | Browser viewport width (default: 1280) |
| `viewportHeight` | number | Browser viewport height (default: 800) |

### Supported WCAG Tags

- `wcag2a` - WCAG 2.0 Level A
- `wcag2aa` - WCAG 2.0 Level AA (default for A/AA)
- `wcag2aaa` - WCAG 2.0 Level AAA
- `wcag21a` - WCAG 2.1 Level A
- `wcag21aa` - WCAG 2.1 Level AA (recommended)
- `wcag22aa` - WCAG 2.2 Level AA
- `best-practice` - Additional best practices

## Available Tools

The A11y MCP server provides these accessibility testing tools:

### 1. Test URL
```json
{
  "method": "test_accessibility",
  "params": {
    "url": "https://example.com",
    "tags": ["wcag21aa"],
    "width": 1280,
    "height": 800
  }
}
```

### 2. Test HTML String
```json
{
  "method": "test_html_string",
  "params": {
    "html": "<div><img src='test.jpg'></div>",
    "tags": ["wcag21aa"]
  }
}
```

### 3. Check Color Contrast
```json
{
  "method": "check_color_contrast",
  "params": {
    "foreground": "#777777",
    "background": "#EEEEEE",
    "fontSize": 16,
    "isBold": false
  }
}
```

### 4. Check ARIA Attributes
```json
{
  "method": "check_aria_attributes",
  "params": {
    "html": "<div role='button' aria-pressed='false'>Click</div>"
  }
}
```

### 5. Get Rules
```json
{
  "method": "get_rules",
  "params": {
    "tags": ["wcag21aa"]
  }
}
```

## Example Usage

### Running Tests with URLs

```bash
# Test a single URL
npm run test:a11y -- --url https://slalom.com --output ./reports

# Test with custom WCAG level
npm run test:a11y -- --url https://example.com --wcagLevel AAA

# Test with verbose logging
npm run test:a11y -- --url https://example.com --verbose
```

### Running Tests with Configuration File

```bash
npm run test:a11y -- --config a11y.config.json
```

## Troubleshooting

### MCP Server Won't Start

**Error**: `Command not found: a11y-mcp-server`

**Solution**: 
```bash
npm run mcp:install
```

### Connection Refused

**Error**: `Cannot connect to http://localhost:3000`

1. Make sure the MCP server is running:
   ```bash
   npm run mcp:server
   ```

2. Check if port 3000 is in use:
   ```bash
   lsof -i :3000
   ```

3. Use a different port:
   ```bash
   MCP_SERVER_PORT=3001 npm run mcp:server
   ```

   Then update `a11y.config.json`:
   ```json
   {
     "mcp": {
       "url": "http://localhost:3001"
     }
   }
   ```

### Timeout Errors

If requests are timing out:

1. Increase the timeout in `a11y.config.json`:
   ```json
   {
     "mcp": {
       "timeout": 60000
     }
   }
   ```

2. Check the bridge process logs for errors

### Memory Issues

If running large tests, increase Node.js memory:

```bash
NODE_OPTIONS=--max-old-space-size=4096 npm run mcp:server
```

## Integration with CI/CD

To use the MCP server in CI/CD pipelines:

### GitHub Actions Example

```yaml
jobs:
  accessibility:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - name: Install dependencies
        run: npm install
      
      - name: Build
        run: npm run build
      
      - name: Install MCP Server
        run: npm run mcp:install
      
      - name: Start MCP Server
        run: npm run mcp:server &
        
      - name: Run A11y Tests
        run: npm run test:a11y -- --url https://your-site.com --output ./reports
      
      - name: Upload Reports
        uses: actions/upload-artifact@v3
        if: always()
        with:
          name: a11y-reports
          path: a11y-reports/
```

## Resources

- [A11y MCP GitHub](https://github.com/ronantakizawa/a11ymcp)
- [MCP Documentation](https://modelcontextprotocol.io/)
- [Axe-Core Documentation](https://github.com/dequelabs/axe-core)
- [WCAG 2.1 Guidelines](https://www.w3.org/WAI/WCAG21/quickref/)

## Support

For issues with:
- **A11y MCP Server**: See [GitHub Issues](https://github.com/ronantakizawa/a11ymcp/issues)
- **This Framework**: Check configuration and logs in `./logs/a11y-test.log`
