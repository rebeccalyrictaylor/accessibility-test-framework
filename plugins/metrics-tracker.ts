import { BasePlugin, PluginContext } from '../src/plugins/plugin-manager';
import { Violation } from '../src/wcag/checker';

/**
 * Example Plugin: Metrics Tracker
 * Tracks accessibility metrics over time
 */
export class MetricsTrackerPlugin extends BasePlugin {
  name = 'metrics-tracker';
  version = '1.0.0';
  private metrics: Map<string, any> = new Map();
  private reportCount = 0;
  private context?: PluginContext;

  async init(context: PluginContext): Promise<void> {
    this.context = context;
    context.logger.info('MetricsTrackerPlugin initialized');
  }

  onViolationDetected(violation: Violation): void {
    const key = violation.criterionId;
    const count = this.metrics.get(key) || 0;
    this.metrics.set(key, count + 1);
  }

  async onReportGenerated(report: any): Promise<void> {
    this.reportCount++;
    
    const metrics = {
      timestamp: new Date().toISOString(),
      score: report.score,
      violations: report.summary.totalViolations,
      critical: report.summary.critical,
      serious: report.summary.serious,
      moderate: report.summary.moderate,
      minor: report.summary.minor,
      wcagLevel: report.wcagLevel,
    };

    if (this.context) {
      this.context.logger.info('Metrics tracked', metrics);
    }

    // In a real implementation, you would save these to a database
    console.log('[MetricsTracker] Report #' + this.reportCount + ':', metrics);
  }

  getMetrics(): Map<string, any> {
    return new Map(this.metrics);
  }

  async destroy(): Promise<void> {
    console.log('[MetricsTracker] Plugin destroyed after tracking', this.reportCount, 'reports');
  }
}

export default MetricsTrackerPlugin;
