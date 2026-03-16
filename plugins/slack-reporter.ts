import { BasePlugin, PluginContext } from '../src/plugins/plugin-manager';
import { Violation } from '../src/wcag/checker';

/**
 * Example Plugin: Slack Reporter
 * Sends accessibility test results to Slack
 */
export class SlackReporterPlugin extends BasePlugin {
  name = 'slack-reporter';
  version = '1.0.0';
  private webhookUrl?: string;
  private channel?: string;

  async init(context: PluginContext): Promise<void> {
    const config = context.config as { webhook_url?: string; channel?: string };
    this.webhookUrl = config.webhook_url;
    this.channel = config.channel || '#general';
    context.logger.info('SlackReporterPlugin initialized');
  }

  onViolationDetected(violation: Violation): void {
    // Could batch violations and send them later
    console.log(`[SlackReporter] Violation detected: ${violation.message}`);
  }

  async onReportGenerated(report: any): Promise<void> {
    if (!this.webhookUrl) {
      console.warn('Slack webhook URL not configured');
      return;
    }

    const message = {
      channel: this.channel,
      attachments: [
        {
          color: report.score >= 70 ? 'good' : 'danger',
          title: 'Accessibility Test Report',
          fields: [
            {
              title: 'Score',
              value: `${report.score}/100`,
              short: true,
            },
            {
              title: 'WCAG Level',
              value: report.wcagLevel,
              short: true,
            },
            {
              title: 'Total Violations',
              value: report.summary.totalViolations.toString(),
              short: true,
            },
            {
              title: 'Critical Issues',
              value: report.summary.critical.toString(),
              short: true,
            },
          ],
          footer: 'Accessibility Test Framework',
          ts: Math.floor(Date.now() / 1000),
        },
      ],
    };

    try {
      const response = await fetch(this.webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(message),
      });

      if (!response.ok) {
        throw new Error(`Slack API error: ${response.statusText}`);
      }

      console.log('[SlackReporter] Report sent to Slack');
    } catch (error) {
      console.error('[SlackReporter] Failed to send report:', error);
    }
  }

  async destroy(): Promise<void> {
    console.log('[SlackReporter] Plugin destroyed');
  }
}

export default SlackReporterPlugin;
