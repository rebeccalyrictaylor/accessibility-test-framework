import { Logger } from '../utils/logger';
import { ScannerError } from '../utils/error-handler';
import { Violation, WCAGLevel } from '../wcag/checker';

export interface ScanOptions {
  includeHidden?: boolean;
  checkImages?: boolean;
  checkForms?: boolean;
  checkHeadings?: boolean;
  checkContrast?: boolean;
  checkKeyboard?: boolean;
  checkLabels?: boolean;
  checkARIA?: boolean;
  customRules?: Array<(doc: Document) => Violation[]>;
}

export interface ScanResult {
  url?: string;
  timestamp: string;
  violations: Violation[];
  warnings: Array<{ message: string; element?: string }>;
  totalIssues: number;
}

export class DOMScanner {
  private logger: Logger;
  private defaultOptions: ScanOptions = {
    includeHidden: false,
    checkImages: true,
    checkForms: true,
    checkHeadings: true,
    checkContrast: false, // Requires special handling
    checkKeyboard: true,
    checkLabels: true,
    checkARIA: true,
  };

  /**
   * Create a new DOM scanner
   * @param logger - Optional logger instance
   */
  constructor(logger?: Logger) {
    this.logger = logger || new Logger();
  }

  /**
   * Scan DOM document for accessibility violations
   * @param doc - Document to scan
   * @param options - Scan options
   * @returns Scan result with violations and warnings
   */
  async scanDocument(doc: Document, options: ScanOptions = {}): Promise<ScanResult> {
    const opts = { ...this.defaultOptions, ...options };
    const violations: Violation[] = [];
    const warnings: Array<{ message: string; element?: string }> = [];

    try {
      // Run all checks
      if (opts.checkImages) {
        violations.push(...this.checkImages(doc));
      }
      if (opts.checkForms) {
        violations.push(...this.checkForms(doc));
      }
      if (opts.checkHeadings) {
        violations.push(...this.checkHeadings(doc));
      }
      if (opts.checkKeyboard) {
        violations.push(...this.checkKeyboard(doc));
      }
      if (opts.checkLabels) {
        violations.push(...this.checkLabels(doc));
      }
      if (opts.checkARIA) {
        violations.push(...this.checkARIA(doc));
      }

      // Run custom rules
      if (opts.customRules && opts.customRules.length > 0) {
        for (const rule of opts.customRules) {
          try {
            violations.push(...rule(doc));
          } catch (error) {
            warnings.push({
              message: `Custom rule failed: ${(error as Error).message}`,
            });
          }
        }
      }

      // Filter out duplicates
      const uniqueViolations = this.deduplicateViolations(violations);

      const result: ScanResult = {
        timestamp: new Date().toISOString(),
        violations: uniqueViolations,
        warnings,
        totalIssues: uniqueViolations.length + warnings.length,
      };

      this.logger.info(`DOM scan completed`, {
        violations: uniqueViolations.length,
        warnings: warnings.length,
      });

      return result;
    } catch (error) {
      throw new ScannerError('Failed to scan document', {
        originalError: (error as Error).message,
      });
    }
  }

  private checkImages(doc: Document): Violation[] {
    const violations: Violation[] = [];
    const images = doc.querySelectorAll('img');

    images.forEach((img, index) => {
      if (!img.hasAttribute('alt')) {
        violations.push({
          id: `img-alt-${index}`,
          criterionId: '1.1.1',
          level: 'A' as any,
          severity: 'critical',
          message: 'Image missing alt text',
          elements: [this.getElementSelector(img)],
          context: {
            tagName: 'img',
            src: img.src,
          },
        });
      } else if (img.getAttribute('alt')?.trim() === '') {
        violations.push({
          id: `img-alt-empty-${index}`,
          criterionId: '1.1.1',
          level: 'A' as any,
          severity: 'serious',
          message: 'Image has empty alt text',
          elements: [this.getElementSelector(img)],
          context: {
            tagName: 'img',
            src: img.src,
          },
        });
      }
    });

    return violations;
  }

  private checkForms(doc: Document): Violation[] {
    const violations: Violation[] = [];
    const inputs = doc.querySelectorAll('input, textarea, select');

    inputs.forEach((input, index) => {
      const hasLabel = this.hasAssociatedLabel(input);
      
      if (!hasLabel && !input.hasAttribute('aria-label ') && !input.hasAttribute('aria-labelledby')) {
        violations.push({
          id: `form-label-${index}`,
          criterionId: '1.3.1',
          level: 'A' as any,
          severity: 'serious',
          message: 'Form field missing label',
          elements: [this.getElementSelector(input)],
          context: {
            tagName: input.tagName,
            type: input.getAttribute('type'),
            id: input.id,
          },
        });
      }

      if (input.hasAttribute('required') && !input.hasAttribute('aria-required')) {
        violations.push({
          id: `form-required-${index}`,
          criterionId: '3.3.1',
          level: 'AA' as any,
          severity: 'moderate',
          message: 'Required field missing aria-required',
          elements: [this.getElementSelector(input)],
        });
      }
    });

    return violations;
  }

  private checkHeadings(doc: Document): Violation[] {
    const violations: Violation[] = [];
    const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let lastLevel = 0;

    headings.forEach((heading, index) => {
      const level = parseInt(heading.tagName[1]);
      
      // Check for skipped heading levels
      if (index > 0 && level - lastLevel > 1) {
        violations.push({
          id: `heading-skip-${index}`,
          criterionId: '1.3.1',
          level: 'A' as any,
          severity: 'moderate',
          message: `Heading level jump from H${lastLevel} to H${level}`,
          elements: [this.getElementSelector(heading)],
        });
      }

      // Check for empty headings
      if (!heading.textContent?.trim()) {
        violations.push({
          id: `heading-empty-${index}`,
          criterionId: '1.3.1',
          level: 'A' as any,
          severity: 'serious',
          message: 'Heading is empty',
          elements: [this.getElementSelector(heading)],
        });
      }

      lastLevel = level;
    });

    return violations;
  }

  private checkKeyboard(doc: Document): Violation[] {
    const violations: Violation[] = [];
    const interactiveElements = doc.querySelectorAll('a, button, input, textarea, select, [role="button"]');

    interactiveElements.forEach((element, index) => {
      const tabindex = element.getAttribute('tabindex');
      
      if (tabindex && parseInt(tabindex) > 0) {
        violations.push({
          id: `keyboard-tabindex-${index}`,
          criterionId: '2.1.1',
          level: 'A' as any,
          severity: 'moderate',
          message: 'Positive tabindex values can cause keyboard navigation issues',
          elements: [this.getElementSelector(element)],
          context: { tabindex },
        });
      }
    });

    return violations;
  }

  private checkLabels(doc: Document): Violation[] {
    const violations: Violation[] = [];
    const labels = doc.querySelectorAll('label');

    labels.forEach((label, index) => {
      const htmlFor = label.getAttribute('for');
      
      if (htmlFor) {
        const associatedControl = doc.getElementById(htmlFor);
        if (!associatedControl) {
          violations.push({
            id: `label-orphan-${index}`,
            criterionId: '1.3.1',
            level: 'A' as any,
            severity: 'serious',
            message: 'Label references non-existent form control',
            elements: [this.getElementSelector(label)],
            context: { htmlFor },
          });
        }
      }
    });

    return violations;
  }

  private checkARIA(doc: Document): Violation[] {
    const violations: Violation[] = [];
    const ariaElements = doc.querySelectorAll('[role], [aria-label], [aria-labelledby]');

    ariaElements.forEach((element, index) => {
      const role = element.getAttribute('role');
      
      // Check for invalid ARIA roles
      if (role && !this.isValidRole(role)) {
        violations.push({
          id: `aria-role-invalid-${index}`,
          criterionId: '4.1.2',
          level: 'A' as any,
          severity: 'serious',
          message: `Invalid ARIA role: ${role}`,
          elements: [this.getElementSelector(element)],
          context: { role },
        });
      }

      // Check for aria-labelledby references
      const ariaLabelledby = element.getAttribute('aria-labelledby');
      if (ariaLabelledby) {
        const ids = ariaLabelledby.split(' ');
        for (const id of ids) {
          if (!doc.getElementById(id)) {
            violations.push({
              id: `aria-labelledby-${index}`,
              criterionId: '1.3.1',
              level: 'A' as any,
              severity: 'serious',
              message: `aria-labelledby references non-existent element: ${id}`,
              elements: [this.getElementSelector(element)],
              context: { id },
            });
            break;
          }
        }
      }
    });

    return violations;
  }

private hasAssociatedLabel(control: Element): boolean {
  const id = control.id;
  const name = control.getAttribute('name');

  // Check for explicit label
  const labels = Array.from(control.ownerDocument?.querySelectorAll('label') || []);
  for (const label of labels) {
    if (label.getAttribute('for') === id) return true;
    if (label.contains(control)) return true;
  }

  return false;
}

  private isValidRole(role: string): boolean {
    const validRoles = [
      'alert', 'alertdialog', 'application', 'article', 'banner', 'button',
      'checkbox', 'columnheader', 'combobox', 'complementary', 'contentinfo',
      'definition', 'dialog', 'directory', 'document', 'feed', 'figure',
      'form', 'grid', 'gridcell', 'group', 'heading', 'img', 'link', 'list',
      'listbox', 'listitem', 'log', 'main', 'marquee', 'math', 'menu',
      'menubar', 'menuitem', 'menuitemcheckbox', 'menuitemradio', 'navigation',
      'none', 'note', 'option', 'presentation', 'progressbar', 'radio',
      'radiogroup', 'region', 'row', 'rowgroup', 'rowheader', 'scrollbar',
      'search', 'searchbox', 'separator', 'slider', 'spinbutton', 'status',
      'switch', 'tab', 'tablist', 'tabpanel', 'textbox', 'timer', 'toolbar',
      'tooltip', 'tree', 'treegrid', 'treeitem',
    ];
    return validRoles.includes(role.toLowerCase());
  }

  private getElementSelector(element: Element): string {
    if (element.id) return `#${element.id}`;
    
    let path: string[] = [];
    let current: Element | null = element;
    
    while (current && current !== current.ownerDocument?.documentElement) {
      let selector = current.tagName.toLowerCase();
      
      if (current.id) {
        selector = `#${current.id}`;
        path.unshift(selector);
        break;
      }
      
      if (current.className) {
        selector += `.${current.className.split(' ').join('.')}`;
      }
      
      path.unshift(selector);
      current = current.parentElement;
    }
    
    return path.join(' > ');
  }

  private deduplicateViolations(violations: Violation[]): Violation[] {
    const seen = new Set<string>();
    const unique: Violation[] = [];

    for (const violation of violations) {
      const key = `${violation.criterionId}-${violation.elements.join(',')}`;
      if (!seen.has(key)) {
        seen.add(key);
        unique.push(violation);
      }
    }

    return unique;
  }
}

/**
 * Factory function to create a DOMScanner
 * @param logger - Optional logger instance
 * @returns New DOMScanner instance
 */
export const createDOMScanner = (logger?: Logger): DOMScanner => {
  return new DOMScanner(logger);
};
