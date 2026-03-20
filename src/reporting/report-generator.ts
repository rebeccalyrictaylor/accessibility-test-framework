import * as fs from 'fs';
import * as path from 'path';
import { Logger } from '../utils/logger';
import { Violation, WCAGLevel } from '../wcag/checker';
import { ReportError } from '../utils/error-handler';

export type ReportFormat = 'json' | 'html' | 'csv' | 'junit';

export interface RemediationSuggestion {
  criterionId: string;
  criterion: string;
  severity: string;
  techniques: string[];
  examples: string[];
}

export interface ReportViolation extends Violation {
  remediation?: RemediationSuggestion;
}

export interface AccessibilityReport {
  title: string;
  timestamp: string;
  url?: string;
  wcagLevel: WCAGLevel;
  summary: {
    totalViolations: number;
    critical: number;
    serious: number;
    moderate: number;
    minor: number;
    compliance: number;
  };
  violations: ReportViolation[];
  score: number;
  recommendations: string[];
}

export class ReportGenerator {
  private logger: Logger;
  private remediationMap: Map<string, RemediationSuggestion> = new Map();

  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
    this.initializeRemediations();
  }

  private initializeRemediations(): void {
    // Image alt text
    this.remediationMap.set('1.1.1', {
      criterionId: '1.1.1',
      criterion: 'Non-text Content',
      severity: 'critical',
      techniques: ['G94', 'H36', 'H37', 'H53'],
      examples: [
        'Add alt="Brief description of image" to img tags',
        'Ensure alt text conveys the purpose or content of the image',
        'For decorative images, use alt=""',
        'For complex images, provide a long description',
      ],
    });

    // Info and Relationships
    this.remediationMap.set('1.3.1', {
      criterionId: '1.3.1',
      criterion: 'Info and Relationships',
      severity: 'critical',
      techniques: ['H48', 'H49', 'H51'],
      examples: [
        'Use semantic HTML elements (header, nav, main, article, aside, footer)',
        'Use proper heading hierarchy (h1, h2, h3, etc.)',
        'Associate form labels with form controls',
        'Use lists for list content (ul, ol, dl)',
      ],
    });

    // Contrast
    this.remediationMap.set('1.4.3', {
      criterionId: '1.4.3',
      criterion: 'Contrast (Minimum)',
      severity: 'serious',
      techniques: ['G18', 'G145', 'G174'],
      examples: [
        'Ensure text has a contrast ratio of at least 4.5:1 against background',
        'For large text (18pt+), minimum ratio is 3:1',
        'Use online contrast checkers to verify ratios',
        'Consider different color blindness scenarios',
      ],
    });

    // Keyboard
    this.remediationMap.set('2.1.1', {
      criterionId: '2.1.1',
      criterion: 'Keyboard',
      severity: 'critical',
      techniques: ['H91', 'SCR20', 'G202'],
      examples: [
        'Avoid using only mouse events; add keyboard events',
        'Implement keyboard navigation for all interactive elements',
        'Use tabindex only for reordering logical flow, not artificial tab stops',
        'Handle Enter and Space keys for buttons and links',
      ],
    });

    // Focus Order
    this.remediationMap.set('2.4.3', {
      criterionId: '2.4.3',
      criterion: 'Focus Order',
      severity: 'serious',
      techniques: ['H4', 'H32', 'H35'],
      examples: [
        'Maintain logical tab order through the page',
        'Avoid positive tabindex values',
        'Make focused elements visually apparent',
        'Implement focus management in custom widgets',
      ],
    });

    // Language
    this.remediationMap.set('3.1.1', {
      criterionId: '3.1.1',
      criterion: 'Language of Page',
      severity: 'serious',
      techniques: ['H57', 'H58', 'SVR5'],
      examples: [
        'Set lang attribute on html element: <html lang="en">',
        'For multi-language content, use lang attribute on specific elements',
        'Indicate language changes to assistive technologies',
      ],
    });

    // Error Identification
    this.remediationMap.set('3.3.1', {
      criterionId: '3.3.1',
      criterion: 'Error Identification',
      severity: 'serious',
      techniques: ['G83', 'ARIA21', 'SCR18'],
      examples: [
        'Use aria-invalid="true" to mark form fields with errors',
        'Provide error messages in accessible text near the field',
        'Use role="alert" for dynamic error messages',
        'Describe the error and suggest correction',
      ],
    });

    // ARIA roles
    this.remediationMap.set('4.1.2', {
      criterionId: '4.1.2',
      criterion: 'Name, Role, Value',
      severity: 'critical',
      techniques: ['ARIA6', 'ARIA9', 'H44'],
      examples: [
        'Use valid ARIA roles from the allowed list',
        'Provide accessible names for custom controls',
        'Use aria-label, aria-labelledby, or visible labels',
        'Ensure state and properties are accessible',
      ],
    });
  }

  generateReport(violations: Violation[], wcagLevel: WCAGLevel, url?: string): AccessibilityReport {
    const reportViolations = violations.map(v => ({
      ...v,
      remediation: this.remediationMap.get(v.criterionId),
    }));

    const summary = this.calculateSummary(reportViolations);
    const score = this.calculateScore(summary);
    const recommendations = this.generateRecommendations(reportViolations);

    const report: AccessibilityReport = {
      title: 'Accessibility Compliance Report',
      timestamp: new Date().toISOString(),
      url,
      wcagLevel,
      summary,
      violations: reportViolations,
      score,
      recommendations,
    };

    this.logger.info('Report generated', {
      violations: reportViolations.length,
      score,
      wcagLevel,
    });

    return report;
  }

  private calculateSummary(violations: ReportViolation[]): AccessibilityReport['summary'] {
    const summary = {
      totalViolations: violations.length,
      critical: 0,
      serious: 0,
      moderate: 0,
      minor: 0,
      compliance: 100,
    };

    violations.forEach(v => {
      switch (v.severity) {
        case 'critical':
          summary.critical++;
          break;
        case 'serious':
          summary.serious++;
          break;
        case 'moderate':
          summary.moderate++;
          break;
        case 'minor':
          summary.minor++;
          break;
      }
    });

    // Calculate compliance percentage
    const weights = {
      critical: 10,
      serious: 5,
      moderate: 2,
      minor: 1,
    };

    const totalWeight = (summary.critical * weights.critical) +
                        (summary.serious * weights.serious) +
                        (summary.moderate * weights.moderate) +
                        (summary.minor * weights.minor);

    summary.compliance = Math.max(0, 100 - Math.min(100, totalWeight));

    return summary;
  }

  private calculateScore(summary: AccessibilityReport['summary']): number {
    const baseScore = summary.compliance;
    const violationPenalty = (summary.critical * 10) + (summary.serious * 5);
    return Math.max(0, Math.round(baseScore - violationPenalty / 10));
  }

  private generateRecommendations(violations: ReportViolation[]): string[] {
    const recommendations: Set<string> = new Set();

    violations.forEach(v => {
      if (v.severity === 'critical') {
        recommendations.add(`Fix critical accessibility issue in ${v.elements[0]}: ${v.message}`);
      }
    });

    // Add general recommendations
    if (violations.some(v => v.criterionId === '1.1.1')) {
      recommendations.add('Ensure all images have descriptive alt text');
    }
    if (violations.some(v => v.criterionId === '1.3.1')) {
      recommendations.add('Use semantic HTML and proper structure');
    }
    if (violations.some(v => v.criterionId === '2.1.1')) {
      recommendations.add('Ensure full keyboard accessibility');
    }
    if (violations.some(v => v.criterionId === '1.4.3')) {
      recommendations.add('Improve color contrast ratios');
    }

    return Array.from(recommendations).slice(0, 5);
  }

  async saveReport(report: AccessibilityReport, format: ReportFormat, outputPath: string): Promise<void> {
    try {
      const dir = path.dirname(outputPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }

      let content = '';

      switch (format) {
        case 'json':
          content = JSON.stringify(report, null, 2);
          break;
        case 'html':
          content = this.generateHTMLReport(report);
          break;
        case 'csv':
          content = this.generateCSVReport(report);
          break;
        case 'junit':
          content = this.generateJunitReport(report);
          break;
      }

      fs.writeFileSync(outputPath, content, 'utf-8');
      this.logger.info(`Report saved`, { format, outputPath });
    } catch (error) {
      throw new ReportError('Failed to save report', {
        format,
        outputPath,
        originalError: (error as Error).message,
      });
    }
  }

  private generateHTMLReport(report: AccessibilityReport): string {
    const criticalColor = '#d32f2f';
    const seriousColor = '#f57c00';
    const moderateColor = '#fbc02d';

    return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${report.title}</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
    .container { max-width: 1000px; margin: 0 auto; background: white; padding: 20px; border-radius: 8px; }
    h1 { color: #333; }
    .summary { background: #e3f2fd; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .score { font-size: 24px; font-weight: bold; color: #1976d2; }
    .violations { margin: 20px 0; }
    .violation { border-left: 4px solid #ddd; padding: 10px; margin: 10px 0; }
    .critical { border-left-color: ${criticalColor}; background: #ffebee; }
    .serious { border-left-color: ${seriousColor}; background: #fff3e0; }
    .moderate { border-left-color: ${moderateColor}; background: #fffde7; }
    .severity { font-weight: bold; padding: 2px 6px; border-radius: 3px; }
    .recommendations { background: #f3e5f5; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .recommendation { margin: 8px 0; padding: 8px; background: white; border-radius: 3px; }
    footer { margin-top: 30px; padding-top: 20px; border-top: 1px solid #ddd; color: #666; font-size: 12px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>${report.title}</h1>
    
    <div class="summary">
      <p><strong>Generated:</strong> ${new Date(report.timestamp).toLocaleString()}</p>
      ${report.url ? `<p><strong>URL:</strong> ${report.url}</p>` : ''}
      <p><strong>WCAG Level:</strong> ${report.wcagLevel}</p>
      <p class="score">Accessibility Score: ${report.score}/100</p>
    </div>

    <h2>Summary</h2>
    <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px;">
      <div><strong>Total Issues:</strong> ${report.summary.totalViolations}</div>
      <div><span style="color: ${criticalColor}">● Critical:</span> ${report.summary.critical}</div>
      <div><span style="color: ${seriousColor}">● Serious:</span> ${report.summary.serious}</div>
      <div><span style="color: ${moderateColor}">● Moderate:</span> ${report.summary.moderate}</div>
      <div>● Minor: ${report.summary.minor}</div>
      <div><strong>Compliance:</strong> ${report.summary.compliance.toFixed(1)}%</div>
    </div>

    ${report.violations.length > 0 ? `
      <h2>Violations</h2>
      <div class="violations">
        ${report.violations.map(v => `
          <div class="violation ${v.severity}">
            <p><strong>${v.message}</strong></p>
            <p><strong>Criterion:</strong> ${v.criterionId}</p>
            <p><strong>Severity:</strong> <span class="severity" style="background: ${this.getSeverityColor(v.severity)}; color: white;">${v.severity}</span></p>
            <p><strong>Elements:</strong> ${v.elements.join(', ')}</p>
            ${v.remediation ? `
              <p><strong>Remediation:</strong></p>
              <ul>
                ${v.remediation.examples.map(ex => `<li>${ex}</li>`).join('')}
              </ul>
            ` : ''}
          </div>
        `).join('')}
      </div>
    ` : '<p>No violations found!</p>'}

    ${report.recommendations.length > 0 ? `
      <h2>Recommendations</h2>
      <div class="recommendations">
        ${report.recommendations.map(r => `<div class="recommendation">• ${r}</div>`).join('')}
      </div>
    ` : ''}

    <footer>
      <p>Generated by Accessibility Test Framework v1.0</p>
      <p><em>This report is provided for informational purposes to help identify and fix accessibility issues.</em></p>
    </footer>
  </div>
</body>
</html>
    `.trim();
  }

  private generateCSVReport(report: AccessibilityReport): string {
    let csv = 'Criterion,Message,Severity,Elements,Remediation Examples\n';

    report.violations.forEach(v => {
      const examples = v.remediation?.examples.join('; ') || '';
      const row = [
        v.criterionId,
        `"${v.message}"`,
        v.severity,
        `"${v.elements.join('; ')}"`,
        `"${examples}"`,
      ].join(',');
      csv += row + '\n';
    });

    return csv;
  }

  private generateJunitReport(report: AccessibilityReport): string {
    const passed = 100 - report.summary.totalViolations; // Simplified
    const tests = report.summary.totalViolations + passed;

    return `<?xml version="1.0" encoding="UTF-8"?>
<testsuites name="Accessibility Tests" tests="${tests}" failures="${report.summary.totalViolations}" time="0">
  <testsuite name="WCAG ${report.wcagLevel} Compliance" tests="${tests}" failures="${report.summary.totalViolations}">
    ${report.violations.map(v => `
    <testcase name="${v.criterionId}: ${v.message}" time="0">
      <failure message="${v.severity}: ${v.message}">
        Elements: ${v.elements.join(', ')}
      </failure>
    </testcase>
    `).join('')}
    <testcase name="Overall Accessibility Score" time="0">
      ${report.score < 70 ? `<failure message="Score ${report.score} is below threshold">Score: ${report.score}/100</failure>` : ''}
    </testcase>
  </testsuite>
</testsuites>`;
  }

  private getSeverityColor(severity: string): string {
    switch (severity) {
      case 'critical':
        return '#d32f2f';
      case 'serious':
        return '#f57c00';
      case 'moderate':
        return '#fbc02d';
      default:
        return '#7cb342';
    }
  }
}

/**
 * Factory function to create a ReportGenerator
 * @param logger - Optional logger instance
 * @returns New ReportGenerator instance
 */
export const createReportGenerator = (logger?: Logger): ReportGenerator => {
  return new ReportGenerator(logger);
};
