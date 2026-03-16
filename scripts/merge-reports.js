// Script to merge multiple accessibility reports

import * as fs from 'fs';
import * as path from 'path';

interface MergeOptions {
  input: string;
  output: string;
}

function parseArgs(): MergeOptions {
  const args = process.argv.slice(2);
  const options: MergeOptions = {
    input: './a11y-reports',
    output: './final-report.html',
  };

  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--input') {
      options.input = args[i + 1];
    } else if (args[i] === '--output') {
      options.output = args[i + 1];
    }
  }

  return options;
}

function mergeReports(inputDir: string): any {
  const files = fs.readdirSync(inputDir).filter(f => f.endsWith('.json'));
  const reports: any[] = [];

  files.forEach(file => {
    const content = fs.readFileSync(path.join(inputDir, file), 'utf-8');
    reports.push(JSON.parse(content));
  });

  if (reports.length === 0) {
    console.warn('No reports found to merge');
    return null;
  }

  // Merge reports
  const merged = {
    generatedAt: new Date().toISOString(),
    totalReports: reports.length,
    reports: reports,
    summary: {
      totalViolations: reports.reduce((sum, r) => sum + (r.summary?.totalViolations || 0), 0),
      averageScore: reports.reduce((sum, r) => sum + (r.score || 0), 0) / reports.length,
    }
  };

  return merged;
}

function generateHTML(merged: any): string {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Merged Accessibility Reports</title>
  <style>
    body { font-family: Arial, sans-serif; margin: 20px; }
    .container { max-width: 1200px; margin: 0 auto; }
    h1 { color: #333; }
    .summary { background: #f0f0f0; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .report { border: 1px solid #ddd; padding: 15px; margin: 10px 0; border-radius: 5px; }
  </style>
</head>
<body>
  <div class="container">
    <h1>Merged Accessibility Reports</h1>
    <div class="summary">
      <p><strong>Generated:</strong> ${merged.generatedAt}</p>
      <p><strong>Total Reports:</strong> ${merged.totalReports}</p>
      <p><strong>Total Violations:</strong> ${merged.summary.totalViolations}</p>
      <p><strong>Average Score:</strong> ${merged.summary.averageScore.toFixed(2)}/100</p>
    </div>
    <h2>Reports</h2>
    ${merged.reports.map((r: any, i: number) => `
      <div class="report">
        <h3>Report ${i + 1}</h3>
        <p>Score: ${r.score}/100</p>
        <p>Violations: ${r.summary?.totalViolations || 0}</p>
      </div>
    `).join('')}
  </div>
</body>
</html>
  `;
}

async function main(): Promise<void> {
  const options = parseArgs();

  try {
    console.log(`Merging reports from ${options.input}...`);
    const merged = mergeReports(options.input);

    if (!merged) {
      process.exit(1);
    }

    const html = generateHTML(merged);
    fs.writeFileSync(options.output, html);

    console.log(`✓ Reports merged successfully: ${options.output}`);
  } catch (error) {
    console.error('Error merging reports:', (error as Error).message);
    process.exit(1);
  }
}

main();
