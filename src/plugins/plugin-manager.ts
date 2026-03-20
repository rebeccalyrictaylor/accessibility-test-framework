import * as path from 'path';
import { Logger } from '../utils/logger';
import { PluginError } from '../utils/error-handler';
import { Violation } from '../wcag/checker';

export interface Plugin {
  name: string;
  version: string;
  init(context: PluginContext): Promise<void>;
  onViolationDetected?(violation: Violation): void;
  onReportGenerated?(report: any): Promise<void>;
  destroy?(): Promise<void>;
}

export interface PluginContext {
  logger: Logger;
  config: any;
}

export class PluginManager {
  private plugins: Map<string, Plugin> = new Map();
  private logger: Logger;

  /**
   * Create a new plugin manager
   * @param logger - Optional logger instance
   */
  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  /**
   * Dynamically load and initialize a plugin
   * @param pluginPath - Path to plugin file
   * @param name - Plugin name
   * @param config - Plugin configuration
   * @throws PluginError if plugin cannot be loaded or initialized
   */
  async loadPlugin(pluginPath: string, name: string, config?: Record<string, any>): Promise<void> {
    try {
      // Dynamically require the plugin
      const pluginModule = require(path.resolve(pluginPath));
      const PluginClass = pluginModule.default || pluginModule[name];

      if (!PluginClass) {
        throw new PluginError(`Plugin class not found in ${pluginPath}`);
      }

      const plugin: Plugin = new PluginClass();

      // Validate plugin
      if (!plugin.name || !plugin.version) {
        throw new PluginError(
          'Plugin must have name and version properties',
          { pluginPath }
        );
      }

      // Initialize plugin
      await plugin.init({
        logger: this.logger,
        config: config || {},
      });

      this.plugins.set(name, plugin);
      this.logger.info(`Plugin loaded: ${name} v${plugin.version}`);
    } catch (error) {
      throw new PluginError(`Failed to load plugin from ${pluginPath}`, {
        pluginPath,
        originalError: (error as Error).message,
      });
    }
  }

  /**
   * Unload a plugin and cleanup resources
   * @param name - Plugin name
   * @throws PluginError if plugin not found
   */
  async unloadPlugin(name: string): Promise<void> {
    const plugin = this.plugins.get(name);
    if (!plugin) {
      throw new PluginError(`Plugin not found: ${name}`);
    }

    if (plugin.destroy) {
      await plugin.destroy();
    }

    this.plugins.delete(name);
    this.logger.info(`Plugin unloaded: ${name}`);
  }

  /**
   * Get plugin by name
   * @param name - Plugin name
   * @returns Plugin instance or undefined if not found
   */
  getPlugin(name: string): Plugin | undefined {
    return this.plugins.get(name);
  }

  /**
   * Get all loaded plugins
   * @returns Array of plugin instances
   */
  getAllPlugins(): Plugin[] {
    return Array.from(this.plugins.values());
  }

  /**
   * Notify all plugins of detected violation
   * @param violation - Violation that was detected
   */
  notifyViolationDetected(violation: Violation): void {
    for (const plugin of this.plugins.values()) {
      if (plugin.onViolationDetected) {
        try {
          plugin.onViolationDetected(violation);
        } catch (error) {
          this.logger.warn(
            `Plugin ${plugin.name} error in onViolationDetected`,
            error as Error
          );
        }
      }
    }
  }

  async notifyReportGenerated(report: any): Promise<void> {
    for (const plugin of this.plugins.values()) {
      if (plugin.onReportGenerated) {
        try {
          await plugin.onReportGenerated(report);
        } catch (error) {
          this.logger.warn(
            `Plugin ${plugin.name} error in onReportGenerated`,
            error as Error
          );
        }
      }
    }
  }

  async destroyAll(): Promise<void> {
    const pluginNames = Array.from(this.plugins.keys());
    for (const name of pluginNames) {
      await this.unloadPlugin(name);
    }
    this.logger.info('All plugins destroyed');
  }

  registerPlugin(plugin: Plugin, name?: string): void {
    const pluginName = name || plugin.name;
    this.plugins.set(pluginName, plugin);
    this.logger.info(`Plugin registered: ${pluginName} v${plugin.version}`);
  }
}

/**
 * Factory function to create a PluginManager
 * @param logger - Optional logger instance
 * @returns New PluginManager instance
 */
export const createPluginManager = (logger?: Logger): PluginManager => {
  return new PluginManager(logger);
};

// Base plugin class for users to extend
export abstract class BasePlugin implements Plugin {
  abstract name: string;
  abstract version: string;

  async init(context: PluginContext): Promise<void> {
    context.logger.debug(`Initializing plugin: ${this.name}`);
  }

  onViolationDetected?(violation: Violation): void;
  onReportGenerated?(report: any): Promise<void>;

  async destroy(): Promise<void> {
    // Override in subclass
  }
}
