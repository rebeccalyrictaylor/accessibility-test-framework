import * as http from 'http';
import * as https from 'https';
import { Logger } from '../utils/logger';
import { MCPError } from '../utils/error-handler';

export interface MCPRequest {
  method: string;
  params?: Record<string, any>;
}

export interface MCPResponse {
  result?: unknown;
  error?: {
    code: number;
    message: string;
  };
}

export interface MCPClientConfig {
  url: string;
  timeout?: number;
  retries?: number;
  logger?: Logger;
}

export class MCPClient {
  private url: URL;
  private timeout: number;
  private retries: number;
  private logger: Logger;

  constructor(config: MCPClientConfig) {
    try {
      this.url = new URL(config.url);
    } catch (e) {
      throw new MCPError('Invalid MCP server URL', {
        url: config.url,
        originalError: (e as Error).message,
      });
    }
    
    this.timeout = config.timeout || 30000;
    this.retries = config.retries || 3;
    this.logger = config.logger || new Logger();
  }

  async request<T = any>(req: MCPRequest): Promise<T> {
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= this.retries; attempt++) {
      try {
        return await this.makeRequest<T>(req);
      } catch (error) {
        lastError = error as Error;
        
        if (attempt < this.retries) {
          this.logger.warn(`MCP request failed, retrying (${attempt + 1}/${this.retries})`, {
            method: req.method,
            error: (error as Error).message,
          });
          
          // Exponential backoff
          await new Promise(resolve => setTimeout(resolve, Math.pow(2, attempt) * 1000));
        }
      }
    }

    throw new MCPError(`Failed to complete MCP request after ${this.retries + 1} attempts`, {
      method: req.method,
      lastError: lastError?.message,
    });
  }

  private makeRequest<T>(req: MCPRequest): Promise<T> {
    return new Promise((resolve, reject) => {
      const isSecure = this.url.protocol === 'https:';
      const client = isSecure ? https : http;

      const requestUrl = new URL(req.method, this.url);
      
      const options = {
        method: 'POST',
        timeout: this.timeout,
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'accessibility-test-framework/1.0',
        },
      };

      const request = client.request(requestUrl, options, (response) => {
        let data = '';

        response.on('data', (chunk) => {
          data += chunk;
        });

        response.on('end', () => {
          try {
            const mresp: MCPResponse = JSON.parse(data);
            
            if (mresp.error) {
              reject(
                new MCPError(`MCP server error: ${mresp.error.message}`, {
                  code: mresp.error.code,
                })
              );
            } else {
              resolve(mresp.result as T);
            }
          } catch (error) {
            reject(
              new MCPError('Failed to parse MCP response', {
                response: data,
                originalError: (error as Error).message,
              })
            );
          }
        });
      });

      request.on('timeout', () => {
        request.destroy();
        reject(new MCPError('MCP request timeout', { timeout: this.timeout }));
      });

      request.on('error', (error) => {
        reject(new MCPError('MCP request failed', { originalError: error.message }));
      });

      // Send request body
      if (req.params) {
        request.write(JSON.stringify(req.params));
      }

      request.end();
    });
  }

  async scanURL(url: string, options?: Record<string, any>): Promise<any> {
    console.log('MCPClient.scanURL called with', { url, options });
    return this.request({
      method: '/test_accessibility',
      params: {
        url: url,
        ...options,
      },
    });
  }

  async checkWCAGCompliance(violations: any[], level: string): Promise<any> {
    return this.request({
      method: '/wcag-check',
      params: {
        violations,
        level,
      },
    });
  }

  async validateAccessibility(url: string): Promise<any> {
    return this.request({
      method: '/validate',
      params: { url },
    });
  }

  async getRemediations(violations: any[]): Promise<any> {
    return this.request({
      method: '/remediate',
      params: { violations },
    });
  }

  async healthCheck(): Promise<boolean> {
    try {
      await this.request({ method: '/health' });
      this.logger.info('MCP server health check passed');
      return true;
    } catch (error) {
      this.logger.error('MCP server health check failed', error as Error);
      return false;
    }
  }
}

/**
 * Factory function to create an MCPClient
 * @param config - MCP client configuration
 * @returns New MCPClient instance
 * @throws MCPError if configuration is invalid
 */
export const createMCPClient = (config: MCPClientConfig): MCPClient => {
  return new MCPClient(config);
};
