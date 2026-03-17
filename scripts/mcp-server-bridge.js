#!/usr/bin/env node

/**
 * MCP Server Bridge
 * 
 * This script bridges the A11y MCP server (which communicates via stdio)
 * to an HTTP server that the accessibility framework can communicate with.
 */

const http = require('http');
const { spawn } = require('child_process');
const readline = require('readline');

const PORT = process.env.MCP_SERVER_PORT || 3000;

// Spawn the A11y MCP server process
const mcpProcess = spawn('npx', ['-y', 'a11y-mcp-server'], {
  stdio: ['pipe', 'pipe', 'pipe'],
});

const rl = readline.createInterface({
  input: mcpProcess.stdout,
  output: mcpProcess.stdin,
  terminal: false,
});

let requestId = 0;
const pendingRequests = new Map();

// Handle MCP server responses
rl.on('line', (line) => {
  try {
    const response = JSON.parse(line);
    const id = response.id;
    
    if (pendingRequests.has(id)) {
      const { resolve, reject } = pendingRequests.get(id);
      pendingRequests.delete(id);
      
      if (response.error) {
        reject(new Error(response.error.message));
      } else {
        resolve(response.result);
      }
    }
  } catch (error) {
    console.error('Failed to parse MCP response:', error);
  }
});

// Function to send requests to MCP server
function sendMCPRequest(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++requestId;
    pendingRequests.set(id, { resolve, reject });
    
    const request = {
      jsonrpc: '2.0',
      id,
      method: 'tools/call',
      params: {
        name: method,
        arguments: params,
      },
    };
    
    mcpProcess.stdin.write(JSON.stringify(request) + '\n');
    
    // Timeout after 60 seconds
    const timeout = setTimeout(() => {
      pendingRequests.delete(id);
      reject(new Error(`MCP request timeout for ${method}`));
    }, 60000);
  });
}

// Create HTTP server
const server = http.createServer(async (req, res) => {
  res.setHeader('Content-Type', 'application/json');
  
if (req.method === 'POST') {
  let body = '';
  
  req.on('data', chunk => {
    body += chunk.toString();
  });
  
  req.on('end', async () => {
    try {
      const method = req.url.slice(1); // Extract method from URL path
      const params = JSON.parse(body);
        
        console.log(`[MCP Bridge] Received request: ${method}`);
        
        // Map HTTP method names to MCP tool names
        const toolName = method;
        
        // List available tools
        if (method === 'list_tools') {
          res.writeHead(200);
          res.end(JSON.stringify({
            result: {
              tools: [
                {
                  name: 'test_accessibility',
                  description: 'Test a URL for accessibility issues',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      url: { type: 'string', description: 'The URL to test' },
                      tags: { type: 'array', description: 'WCAG tags to test against' },
                      width: { type: 'number', description: 'Viewport width (default: 1280)' },
                      height: { type: 'number', description: 'Viewport height (default: 800)' },
                    },
                    required: ['url'],
                  },
                },
                {
                  name: 'test_html_string',
                  description: 'Test an HTML string for accessibility issues',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      html: { type: 'string', description: 'The HTML content to test' },
                      tags: { type: 'array', description: 'WCAG tags to test against' },
                      width: { type: 'number', description: 'Viewport width (default: 1280)' },
                      height: { type: 'number', description: 'Viewport height (default: 800)' },
                    },
                    required: ['html'],
                  },
                },
                {
                  name: 'check_color_contrast',
                  description: 'Check color contrast for WCAG compliance',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      foreground: { type: 'string', description: 'Foreground color' },
                      background: { type: 'string', description: 'Background color' },
                      fontSize: { type: 'number', description: 'Font size in pixels' },
                      isBold: { type: 'boolean', description: 'Whether text is bold' },
                    },
                    required: ['foreground', 'background'],
                  },
                },
                {
                  name: 'check_aria_attributes',
                  description: 'Check ARIA attributes usage',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      html: { type: 'string', description: 'HTML content to test' },
                    },
                    required: ['html'],
                  },
                },
                {
                  name: 'get_rules',
                  description: 'Get available accessibility rules',
                  inputSchema: {
                    type: 'object',
                    properties: {
                      tags: { type: 'array', description: 'Filter rules by tags' },
                    },
                  },
                },
              ],
            },
          }));
          return;
        }
        
        // Send request to MCP server
        const result = await sendMCPRequest(toolName, params);
        
        res.writeHead(200);
        res.end(JSON.stringify({ result }));
      } catch (error) {
        console.error('Error handling request:', error);
        res.writeHead(500);
        res.end(JSON.stringify({ error: { message: error.message } }));
      }
    });
  } else if (req.method === 'GET' && req.url === '/health') {
    res.writeHead(200);
    res.end(JSON.stringify({ status: 'ok', mcp: true }));
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: {'message': 'Not found' } }));
  }
});

// Handle MCP process errors
mcpProcess.stderr.on('data', (data) => {
  console.error(`[MCP Server] ${data}`);
});

mcpProcess.on('error', (error) => {
  console.error('Failed to start MCP server:', error);
  process.exit(1);
});

mcpProcess.on('close', (code) => {
  console.log(`MCP server exited with code ${code}`);
  process.exit(code);
});

// Start HTTP server
server.listen(PORT, () => {
  console.log(`MCP Server Bridge listening on http://localhost:${PORT}`);
  console.log('Available endpoints:');
  console.log('  GET  /health - Health check');
  console.log('  POST / - Forward MCP requests');
  console.log('  POST / {"method": "list_tools"} - List available tools');
});

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('Shutting down MCP server bridge...');
  rl.close();
  mcpProcess.kill();
  server.close(() => {
    process.exit(0);
  });
});
