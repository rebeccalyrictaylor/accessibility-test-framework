import { Logger } from '../utils/logger';

export enum WCAGLevel {
  A = 'A',
  AA = 'AA',
  AAA = 'AAA',
}

export interface WCAGCriterion {
  id: string;
  name: string;
  level: WCAGLevel;
  description: string;
  techniques: string[];
}

export interface Violation {
  id: string;
  criterionId: string;
  level: WCAGLevel;
  severity: 'critical' | 'serious' | 'moderate' | 'minor';
  message: string;
  elements: string[];
  context?: Record<string, any>;
}

export interface ComplianceResult {
  level: WCAGLevel;
  passed: number;
  failed: number;
  violations: Violation[];
  coverage: number; // percentage of criteria checked
}

// WCAG 2.1 Criteria Database
const WCAG_CRITERIA: Map<string, WCAGCriterion> = new Map([
  // Level A
  ['1.1.1', {
    id: '1.1.1',
    name: 'Non-text Content',
    level: WCAGLevel.A,
    description: 'All non-text content that is presented to the user has a text alternative',
    techniques: ['G94', 'H36', 'H37', 'H53'],
  }],
  ['1.3.1', {
    id: '1.3.1',
    name: 'Info and Relationships',
    level: WCAGLevel.A,
    description: 'Information, structure, and relationships conveyed through presentation can be programmatically determined',
    techniques: ['H48', 'H49', 'H51'],
  }],
  ['1.4.1', {
    id: '1.4.1',
    name: 'Use of Color',
    level: WCAGLevel.A,
    description: 'Color is not used as the only visual means of conveying information',
    techniques: ['G14', 'H73', 'G205'],
  }],
  ['2.1.1', {
    id: '2.1.1',
    name: 'Keyboard',
    level: WCAGLevel.A,
    description: 'All functionality of the content is operable through a keyboard interface',
    techniques: ['H91', 'SCR20', 'G202'],
  }],
  ['2.4.1', {
    id: '2.4.1',
    name: 'Bypass Blocks',
    level: WCAGLevel.A,
    description: 'A mechanism is available to bypass blocks of content that are repeated on multiple Web pages',
    techniques: ['H69', 'H64', 'H50'],
  }],
  
  // Level AA
  ['1.4.3', {
    id: '1.4.3',
    name: 'Contrast (Minimum)',
    level: WCAGLevel.AA,
    description: 'The visual presentation of text and images of text has a contrast ratio of at least 4.5:1',
    techniques: ['G18', 'G145', 'G174'],
  }],
  ['2.4.3', {
    id: '2.4.3',
    name: 'Focus Order',
    level: WCAGLevel.AA,
    description: 'If a Web page can be navigated sequentially and the navigation sequences affect meaning or operation',
    techniques: ['H4', 'H32', 'H35'],
  }],
  ['3.1.1', {
    id: '3.1.1',
    name: 'Language of Page',
    level: WCAGLevel.AA,
    description: 'The default human language of each Web page can be programmatically determined',
    techniques: ['H57', 'H58', 'SVR5'],
  }],
  ['3.2.1', {
    id: '3.2.1',
    name: 'On Focus',
    level: WCAGLevel.AA,
    description: 'When any user interface component receives focus, it does not cause a change of context',
    techniques: ['H32', 'SCR20', 'SRI13'],
  }],
  ['3.3.1', {
    id: '3.3.1',
    name: 'Error Identification',
    level: WCAGLevel.AA,
    description: 'If an input error is automatically detected, the item that is in error is identified',
    techniques: ['G83', 'ARIA21', 'SCR18'],
  }],
  
  // Level AAA
  ['1.4.6', {
    id: '1.4.6',
    name: 'Contrast (Enhanced)',
    level: WCAGLevel.AAA,
    description: 'The visual presentation of text and images of text has a contrast ratio of at least 7:1',
    techniques: ['G17', 'G144', 'G182'],
  }],
  ['2.4.8', {
    id: '2.4.8',
    name: 'Location',
    level: WCAGLevel.AAA,
    description: 'Information about the user\'s location within a set of Web pages is available',
    techniques: ['G63', 'H59', 'G128'],
  }],
  ['3.1.5', {
    id: '3.1.5',
    name: 'Reading Level',
    level: WCAGLevel.AAA,
    description: 'When text requires reading ability more advanced than the lower secondary education level',
    techniques: ['G86', 'G103', 'G79'],
  }],
  ['4.1.2', {
    id: '4.1.2',
    name: 'Name, Role, Value',
    level: WCAGLevel.A,
    description: 'For all user interface components, the name and role can be programmatically determined',
    techniques: ['ARIA4', 'ARIA5', 'ARIA16', 'G108', 'H88', 'H91'],
  }],
]);

export class WCAGComplianceChecker {
  private logger: Logger;

  /**
   * Create a new WCAG compliance checker
   * @param logger - Optional logger instance
   */
  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  /**
   * Check WCAG compliance level against violations
   * @param violations - Array of violations to check
   * @param targetLevel - Target WCAG level to validate
   * @returns Compliance result with summary and violations
   */
  checkCompliance(violations: Violation[], targetLevel: WCAGLevel): ComplianceResult {
    // Get all criteria up to target level
    const targetCriteria = this.getCriteriaForLevel(targetLevel);
    
    // Filter violations by target level
    const relevantViolations = violations.filter(v => {
      const levels = [WCAGLevel.A, WCAGLevel.AA, WCAGLevel.AAA];
      return levels.indexOf(v.level) <= levels.indexOf(targetLevel);
    });

    const failedCriteria = new Set(relevantViolations.map(v => v.criterionId));
    const passed = targetCriteria.size - failedCriteria.size;
    const failed = failedCriteria.size;
    const coverage = targetCriteria.size > 0 ? ((passed + failed) / targetCriteria.size) * 100 : 0;

    this.logger.info(`Compliance check completed`, {
      level: targetLevel,
      passed,
      failed,
      coverage: coverage.toFixed(2),
    });

    return {
      level: targetLevel,
      passed,
      failed,
      violations: relevantViolations,
      coverage,
    };
  }

  private getCriteriaForLevel(level: WCAGLevel): Set<string> {
    const criteria = new Set<string>();
    const levels = [WCAGLevel.A, WCAGLevel.AA, WCAGLevel.AAA];
    const maxLevel = levels.indexOf(level);

    for (const [id, criterion] of WCAG_CRITERIA) {
      if (levels.indexOf(criterion.level) <= maxLevel) {
        criteria.add(id);
      }
    }

    return criteria;
  }

  /**
   * Get WCAG criterion by ID
   * @param id - Criterion ID (e.g., '1.1.1')
   * @returns Criterion definition or undefined if not found
   */
  getCriterion(id: string): WCAGCriterion | undefined {
    return WCAG_CRITERIA.get(id);
  }

  /**
   * Get all WCAG criteria
   * @returns Map of all criteria indexed by ID
   */
  getAllCriteria(): Map<string, WCAGCriterion> {
    return new Map(WCAG_CRITERIA);
  }

  /**
   * Get severity level for criterion
   * @param criterionId - Criterion ID
   * @returns Severity level
   */
  getSeverity(criterionId: string): 'critical' | 'serious' | 'moderate' | 'minor' {
    const criterion = this.getCriterion(criterionId);
    if (!criterion) return 'minor';

    // Severity mapping based on WCAG level
    switch (criterion.level) {
      case WCAGLevel.A:
        return 'critical';
      case WCAGLevel.AA:
        return 'serious';
      case WCAGLevel.AAA:
        return 'moderate';
      default:
        return 'minor';
    }
  }

  /**
   * Validate violations against WCAG criteria
   * @param violations - Array of violations to validate
   * @returns Validation result with valid and invalid violations
   */
  validateViolations(violations: Violation[]): { valid: Violation[]; invalid: Array<{ violation: Violation; reason: string }> } {
    const valid: Violation[] = [];
    const invalid: Array<{ violation: Violation; reason: string }> = [];

    for (const violation of violations) {
      // Check if criterion exists and level is valid
      const criterion = this.getCriterion(violation.criterionId);
      
      if (!criterion) {
        invalid.push({
          violation,
          reason: `Unknown criterion: ${violation.criterionId}`,
        });
        continue;
      }

      if (!Object.values(WCAGLevel).includes(violation.level)) {
        invalid.push({
          violation,
          reason: `Invalid WCAG level: ${violation.level}`,
        });
        continue;
      }

      if (!violation.elements || violation.elements.length === 0) {
        invalid.push({
          violation,
          reason: 'No affected elements specified',
        });
        continue;
      }

      valid.push(violation);
    }

    this.logger.info(`Violations validated`, {
      valid: valid.length,
      invalid: invalid.length,
    });

    return { valid, invalid };
  }

  getRemediationTechniques(criterionId: string): string[] {
    const criterion = this.getCriterion(criterionId);
    return criterion ? criterion.techniques : [];
  }
}

/**
 * Factory function to create a WCAGComplianceChecker
 * @param logger - Optional logger instance
 * @returns New WCAGComplianceChecker instance
 */
export const createWCAGChecker = (logger?: Logger): WCAGComplianceChecker => {
  return new WCAGComplianceChecker(logger);
};
