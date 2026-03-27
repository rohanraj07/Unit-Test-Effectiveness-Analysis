#!/usr/bin/env node

/**
 * INTELLIGENT TEST EFFECTIVENESS ANALYZER - CLI TOOL
 * 
 * Smart tool that:
 * 1. Detects whether analyzing app or library
 * 2. Auto-derives dependency graph
 * 3. Runs analysis on entity + all dependencies
 * 4. Generates reports with PR gating recommendations
 * 5. Provides developer-friendly guidance
 * 6. Outputs PR-gate-ready JSON
 * 
 * Usage:
 *   node test-effectiveness-cli.js analyze --path ./apps/web-angular
 *   node test-effectiveness-cli.js analyze --path ./libs/shared/ui
 *   node test-effectiveness-cli.js analyze --path ./apps/api-nestjs --threshold 75
 *   node test-effectiveness-cli.js pr-check --path ./apps/web-angular --base main
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const readline = require('readline');

// ============================================================================
// CONFIGURATION
// ============================================================================

const CONFIG = {
  THRESHOLD: {
    CRITICAL: 95,      // A+ - Keep this way
    GOOD: 85,          // A/A- - Acceptable
    ACCEPTABLE: 75,    // B - Okay, but plan improvement
    POOR: 65,          // C - Below expectations
    CRITICAL_LOW: 50   // D/F - Unacceptable, block PR
  },
  
  PRIORITY_WEIGHTS: {
    APP: 1.0,
    FEATURE_LIB: 0.8,
    SHARED_LIB: 0.9
  }
};

// ============================================================================
// INTELLIGENT ANALYZER CLASS
// ============================================================================

class IntelligentTestAnalyzer {
  constructor(options = {}) {
    this.options = options;
    this.entityPath = null;
    this.entityType = null;      // 'app', 'feature-lib', 'shared-lib'
    this.entityName = null;
    this.dependencies = new Map();
    this.results = null;
  }

  /**
   * Main entry point: Interactive mode or CLI args
   */
  async run() {
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║   INTELLIGENT TEST EFFECTIVENESS ANALYZER                      ║');
    console.log('║   Smart Per-App/Per-Lib Analysis with Dependency Detection     ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    // Determine mode
    if (this.options.path) {
      // CLI mode
      await this.analyzeEntity(this.options.path);
    } else if (this.options.prCheck) {
      // PR gating mode
      await this.prGateCheck(this.options.path || process.cwd());
    } else {
      // Interactive mode
      await this.interactiveMode();
    }
  }

  /**
   * Interactive mode: Ask user for input
   */
  async interactiveMode() {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout
    });

    const question = (prompt) => new Promise(resolve => rl.question(prompt, resolve));

    console.log('📁 Available options:');
    console.log('   1. Analyze app (e.g., apps/web-angular)');
    console.log('   2. Analyze library (e.g., libs/shared/ui)');
    console.log('   3. PR gate check (analyze changed paths)');
    console.log('   4. Compare multiple apps/libs\n');

    const choice = await question('Enter choice (1-4): ');

    let entityPath;
    if (choice === '1' || choice === '2') {
      entityPath = await question('Enter path (e.g., ./apps/web-angular): ');
      await this.analyzeEntity(entityPath.trim());
    } else if (choice === '3') {
      const baseBranch = await question('Enter base branch (default: main): ') || 'main';
      await this.prGateCheck(process.cwd(), baseBranch);
    } else if (choice === '4') {
      const paths = await question('Enter paths (comma-separated): ');
      await this.compareMultiple(paths.trim().split(',').map(p => p.trim()));
    }

    rl.close();
  }

  /**
   * Analyze a single entity (app or lib) + dependencies
   */
  async analyzeEntity(entityPath) {
    try {
      console.log(`\n🔍 Analyzing: ${entityPath}\n`);

      // Step 1: Detect entity type
      this.entityPath = path.resolve(entityPath);
      this.detectEntityType();

      if (!this.entityType) {
        console.error('❌ Error: Could not determine entity type. Ensure it has tsconfig.json or src/ directory');
        process.exit(1);
      }

      console.log(`✅ Detected: ${this.entityType.toUpperCase()} - ${this.entityName}`);

      // Step 2: Derive dependencies
      console.log('\n📊 Deriving dependency graph...');
      await this.deriveDependencies();

      // Step 3: Run test analysis
      console.log('\n🧪 Running test analysis...');
      this.results = await this.analyzeTests();

      // Step 4: Generate reports
      console.log('\n📝 Generating reports...');
      await this.generateReports();

      // Step 5: Provide guidance
      this.provideGuidance();

    } catch (err) {
      console.error('\n❌ Error:', err.message);
      process.exit(1);
    }
  }

  /**
   * Detect if entity is app, feature-lib, or shared-lib
   */
  detectEntityType() {
    if (!fs.existsSync(this.entityPath)) {
      throw new Error(`Path not found: ${this.entityPath}`);
    }

    const stat = fs.statSync(this.entityPath);
    if (!stat.isDirectory()) {
      throw new Error(`Not a directory: ${this.entityPath}`);
    }

    // Extract name
    this.entityName = path.basename(this.entityPath);

    // Check for apps
    if (this.entityPath.includes('/apps/')) {
      this.entityType = 'app';
      return;
    }

    // Check for libs/feature
    if (this.entityPath.includes('/libs/feature/')) {
      this.entityType = 'feature-lib';
      return;
    }

    // Check for libs/shared
    if (this.entityPath.includes('/libs/shared/')) {
      this.entityType = 'shared-lib';
      return;
    }

    // Heuristic: check for app.module.ts (NestJS) or main.ts (Angular)
    if (fs.existsSync(path.join(this.entityPath, 'src', 'app.module.ts'))) {
      this.entityType = 'app';
      return;
    }

    if (fs.existsSync(path.join(this.entityPath, 'src', 'main.ts'))) {
      this.entityType = 'app';
      return;
    }

    // Default to feature-lib
    this.entityType = 'feature-lib';
  }

  /**
   * Derive all dependencies for this entity
   */
  async deriveDependencies() {
    try {
      const tsconfigPath = path.join(this.entityPath, 'tsconfig.json');

      if (!fs.existsSync(tsconfigPath)) {
        console.log('  ⚠️  No tsconfig.json found. Skipping dependency detection.');
        return;
      }

      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      const paths = tsconfig.compilerOptions?.paths || {};

      console.log(`  Found ${Object.keys(paths).length} path aliases`);

      for (const [alias, [libPath]] of Object.entries(paths)) {
        // Extract clean lib name: @feature/auth -> feature/auth
        const libKey = alias.replace(/^@/, '').replace(/\/\*$/, '');

        // Resolve full path
        const fullPath = path.resolve(path.dirname(tsconfigPath), libPath);

        if (fs.existsSync(fullPath)) {
          this.dependencies.set(libKey, {
            name: libKey,
            path: fullPath,
            type: this.getLibType(fullPath),
            alias
          });
          console.log(`  ✓ ${libKey}`);
        }
      }

      console.log(`\n✅ Found ${this.dependencies.size} dependencies`);

    } catch (err) {
      console.warn(`  ⚠️  Error reading dependencies: ${err.message}`);
    }
  }

  /**
   * Determine library type
   */
  getLibType(libPath) {
    if (libPath.includes('/feature/')) return 'feature';
    if (libPath.includes('/shared/')) return 'shared';
    return 'other';
  }

  /**
   * Run test analysis on entity + dependencies
   */
  async analyzeTests() {
    const results = {
      entity: {
        name: this.entityName,
        type: this.entityType,
        path: this.entityPath,
        metrics: this.getTestMetrics(this.entityPath),
        antiPatterns: this.getAntiPatterns(this.entityPath),
        score: 0
      },
      dependencies: [],
      aggregatedScore: 0,
      dependencyImpactScore: 0,
      timestamp: new Date().toISOString()
    };

    // Score entity
    results.entity.score = this.calculateScore(
      results.entity.metrics,
      results.entity.antiPatterns
    );

    // Score dependencies
    let depScoreSum = 0;
    let depWeightSum = 0;

    for (const [libKey, lib] of this.dependencies) {
      const libMetrics = this.getTestMetrics(lib.path);
      const libAntiPatterns = this.getAntiPatterns(lib.path);
      const libScore = this.calculateScore(libMetrics, libAntiPatterns);

      const weight = this.getLibWeight(lib.type);

      results.dependencies.push({
        name: libKey,
        type: lib.type,
        score: libScore,
        metrics: libMetrics,
        antiPatterns: libAntiPatterns,
        weight
      });

      depScoreSum += libScore * weight;
      depWeightSum += weight;
    }

    const avgDepScore = depWeightSum > 0 ? depScoreSum / depWeightSum : results.entity.score;

    // Aggregate: 70% entity, 30% dependencies (entity is primary)
    results.aggregatedScore = (results.entity.score * 0.7) + (avgDepScore * 0.3);
    results.dependencyImpactScore = avgDepScore - results.entity.score;

    return results;
  }

  /**
   * Get test metrics for a path
   */
  getTestMetrics(entityPath) {
    try {
      // Count test files
      const testFiles = this.findTestFiles(entityPath);

      // Get coverage if available
      const coveragePath = path.join(entityPath, 'coverage', 'coverage-summary.json');
      let lineCoverage = 0, branchCoverage = 0, functionCoverage = 0;

      if (fs.existsSync(coveragePath)) {
        try {
          const coverage = JSON.parse(fs.readFileSync(coveragePath, 'utf8'));
          const total = coverage.total;
          lineCoverage = total.lines?.pct || 0;
          branchCoverage = total.branches?.pct || 0;
          functionCoverage = total.functions?.pct || 0;
        } catch (e) {
          // Ignore coverage parsing errors
        }
      }

      return {
        testFileCount: testFiles.length,
        lineCoverage,
        branchCoverage,
        functionCoverage,
        estimatedMutationScore: Math.min(
          lineCoverage,
          (branchCoverage * 0.8 + lineCoverage * 0.2)
        )
      };
    } catch (e) {
      return {
        testFileCount: 0,
        lineCoverage: 0,
        branchCoverage: 0,
        functionCoverage: 0,
        estimatedMutationScore: 0
      };
    }
  }

  /**
   * Find all test files in a directory
   */
  findTestFiles(dir) {
    try {
      const output = execSync(
        `find "${dir}" -name "*.spec.ts" -not -path "*/node_modules/*" 2>/dev/null || true`,
        { encoding: 'utf8', stdio: 'pipe' }
      );
      return output.trim().split('\n').filter(f => f);
    } catch {
      return [];
    }
  }

  /**
   * Get anti-patterns for a path
   */
  getAntiPatterns(entityPath) {
    const antiPatterns = {
      onlyTruthy: 0,
      emptyMocks: 0,
      skipPattern: 0,
      asyncMisuse: 0,
      noAssertions: 0
    };

    try {
      const testFiles = this.findTestFiles(entityPath);

      for (const testFile of testFiles) {
        try {
          const content = fs.readFileSync(testFile, 'utf8');
          antiPatterns.onlyTruthy += (content.match(/\.toBeTruthy\(\)/g) || []).length;
          antiPatterns.emptyMocks += (content.match(/useValue\s*:\s*\{\s*\}/g) || []).length;
          antiPatterns.skipPattern += (content.match(/(?:xit|xdescribe|\.skip)\s*\(/g) || []).length;
          antiPatterns.asyncMisuse += (content.match(/\(done\)\s*=>/g) || []).length;
          antiPatterns.noAssertions += (content.match(/expect\(\)\.toBeDefined/g) || []).length;
        } catch (e) {
          // Skip files that can't be read
        }
      }
    } catch (e) {
      // Skip if analysis fails
    }

    return antiPatterns;
  }

  /**
   * Calculate composite score
   */
  calculateScore(metrics, antiPatterns) {
    const totalPatterns = Object.values(antiPatterns).reduce((a, b) => a + b, 0);

    const mutationResilience = Math.min(100, metrics.estimatedMutationScore);
    const branchCompleteness = Math.min(100, (metrics.branchCoverage / 85) * 100);
    const assertionStrength = Math.max(0, 100 - (totalPatterns * 2));
    const mockFidelity = Math.max(0, 100 - (antiPatterns.emptyMocks * 4));
    const maintainability = Math.min(100, metrics.testFileCount > 0 ? 75 : 50);

    return (
      (mutationResilience * 0.25) +
      (branchCompleteness * 0.20) +
      (assertionStrength * 0.20) +
      (mockFidelity * 0.15) +
      (maintainability * 0.20)
    );
  }

  /**
   * Get weight for library type
   */
  getLibWeight(libType) {
    return CONFIG.PRIORITY_WEIGHTS[libType.toUpperCase()] || 0.7;
  }

  /**
   * Generate reports
   */
  async generateReports() {
    const reportDir = './reports';
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }

    const timestamp = new Date().toISOString().split('T')[0];
    const baseName = `${this.entityName}-${timestamp}`;

    // Markdown report
    const mdReport = this.generateMarkdownReport();
    const mdPath = path.join(reportDir, `${baseName}.md`);
    fs.writeFileSync(mdPath, mdReport);
    console.log(`  ✅ Markdown: ${mdPath}`);

    // JSON report (for PR gating)
    const jsonPath = path.join(reportDir, `${baseName}.json`);
    fs.writeFileSync(jsonPath, JSON.stringify(this.results, null, 2));
    console.log(`  ✅ JSON: ${jsonPath}`);

    // HTML report
    const htmlReport = this.generateHtmlReport();
    const htmlPath = path.join(reportDir, `${baseName}.html`);
    fs.writeFileSync(htmlPath, htmlReport);
    console.log(`  ✅ HTML: ${htmlPath}`);
  }

  /**
   * Generate Markdown report
   */
  generateMarkdownReport() {
    const r = this.results;
    const grade = this.getGrade(r.aggregatedScore);

    let md = `# Test Effectiveness Report
**Entity**: ${r.entity.name}  
**Type**: ${r.entity.type}  
**Date**: ${new Date(r.timestamp).toLocaleString()}

## 📊 Overall Score: ${r.aggregatedScore.toFixed(1)}/100 (${grade})

\`\`\`
${this.drawScoreBar(r.aggregatedScore)}
\`\`\`

## Entity Metrics

**Name**: ${r.entity.name}  
**Score**: ${r.entity.score.toFixed(1)}/100 (${this.getGrade(r.entity.score)})

### Coverage
- Line: ${r.entity.metrics.lineCoverage.toFixed(0)}%
- Branch: ${r.entity.metrics.branchCoverage.toFixed(0)}%
- Function: ${r.entity.metrics.functionCoverage.toFixed(0)}%
- Est. Mutation: ${r.entity.metrics.estimatedMutationScore.toFixed(0)}%

### Anti-Patterns
- Only Truthy: ${r.entity.antiPatterns.onlyTruthy}
- Empty Mocks: ${r.entity.antiPatterns.emptyMocks}
- Skipped: ${r.entity.antiPatterns.skipPattern}
- Async Issues: ${r.entity.antiPatterns.asyncMisuse}

## Dependencies

Total: ${r.dependencies.length}

${r.dependencies.length > 0 ? `
| Lib | Type | Score | Grade | Impact |
|-----|------|-------|-------|--------|
${r.dependencies.map(d => `| ${d.name} | ${d.type} | ${d.score.toFixed(1)} | ${this.getGrade(d.score)} | ${d.weight > 0.5 ? '⚠️ HIGH' : 'Medium'} |`).join('\n')}

**Dependency Impact**: ${r.dependencyImpactScore > 0 ? '+' : ''}${r.dependencyImpactScore.toFixed(1)} points
` : 'No dependencies found.'}

## PR Gating

${this.getPRGatingRecommendation(r.aggregatedScore)}
`;

    return md;
  }

  /**
   * Generate HTML report
   */
  generateHtmlReport() {
    const r = this.results;
    const grade = this.getGrade(r.aggregatedScore);

    return `<!DOCTYPE html>
<html>
<head>
  <title>Test Effectiveness Report - ${r.entity.name}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto; background: #f5f5f5; padding: 20px; }
    .container { max-width: 1000px; margin: 0 auto; background: white; border-radius: 8px; box-shadow: 0 2px 8px rgba(0,0,0,0.1); overflow: hidden; }
    header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 40px; text-align: center; }
    h1 { margin-bottom: 10px; }
    .score-box { display: grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap: 20px; padding: 40px; background: #f8f9fa; }
    .metric-card { background: white; padding: 20px; border-radius: 8px; border-left: 4px solid #667eea; }
    .metric-value { font-size: 2.5em; font-weight: bold; color: #667eea; }
    .metric-label { color: #666; margin-top: 8px; font-size: 0.9em; }
    main { padding: 40px; }
    h2 { color: #333; margin: 30px 0 15px; border-bottom: 2px solid #667eea; padding-bottom: 10px; }
    table { width: 100%; border-collapse: collapse; margin: 20px 0; }
    th { background: #667eea; color: white; padding: 12px; text-align: left; }
    td { padding: 12px; border-bottom: 1px solid #eee; }
    tr:hover { background: #f8f9fa; }
    .status-good { color: #27ae60; font-weight: bold; }
    .status-warning { color: #f39c12; font-weight: bold; }
    .status-danger { color: #e74c3c; font-weight: bold; }
    footer { background: #f8f9fa; padding: 20px; text-align: center; border-top: 1px solid #eee; font-size: 0.9em; color: #666; }
  </style>
</head>
<body>
  <div class="container">
    <header>
      <h1>📊 Test Effectiveness Report</h1>
      <p>${r.entity.name} • ${new Date(r.timestamp).toLocaleString()}</p>
    </header>
    
    <div class="score-box">
      <div class="metric-card">
        <div class="metric-value">${r.aggregatedScore.toFixed(1)}</div>
        <div class="metric-label">Overall Score</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${grade}</div>
        <div class="metric-label">Grade</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${r.entity.metrics.branchCoverage.toFixed(0)}%</div>
        <div class="metric-label">Branch Coverage</div>
      </div>
      <div class="metric-card">
        <div class="metric-value">${r.dependencies.length}</div>
        <div class="metric-label">Dependencies</div>
      </div>
    </div>
    
    <main>
      <h2>📈 Details</h2>
      <table>
        <tr>
          <td><strong>Entity Type</strong></td>
          <td>${r.entity.type}</td>
        </tr>
        <tr>
          <td><strong>Entity Score</strong></td>
          <td class="${this.getStatusClass(r.entity.score)}">${r.entity.score.toFixed(1)}/100</td>
        </tr>
        <tr>
          <td><strong>Estimated Mutation Score</strong></td>
          <td>${r.entity.metrics.estimatedMutationScore.toFixed(0)}%</td>
        </tr>
        <tr>
          <td><strong>Test Files</strong></td>
          <td>${r.entity.metrics.testFileCount}</td>
        </tr>
        <tr>
          <td><strong>Anti-Pattern Count</strong></td>
          <td>${Object.values(r.entity.antiPatterns).reduce((a,b) => a+b, 0)}</td>
        </tr>
      </table>
      
      ${r.dependencies.length > 0 ? `
      <h2>🔗 Dependencies</h2>
      <table>
        <tr>
          <th>Library</th>
          <th>Type</th>
          <th>Score</th>
          <th>Grade</th>
          <th>Impact</th>
        </tr>
        ${r.dependencies.map(d => `
        <tr>
          <td><strong>${d.name}</strong></td>
          <td>${d.type}</td>
          <td class="${this.getStatusClass(d.score)}">${d.score.toFixed(1)}</td>
          <td>${this.getGrade(d.score)}</td>
          <td>${d.weight > 0.5 ? '⚠️ HIGH' : 'Medium'}</td>
        </tr>
        `).join('')}
      </table>
      ` : ''}
    </main>
    
    <footer>
      <p>Generated by Intelligent Test Effectiveness Analyzer</p>
    </footer>
  </div>
</body>
</html>`;
  }

  /**
   * Provide developer guidance
   */
  provideGuidance() {
    const score = this.results.aggregatedScore;

    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║                        GUIDANCE                                ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    if (score >= 90) {
      console.log('✅ EXCELLENT: Test quality is production-ready');
      console.log('   → Maintain current standards');
      console.log('   → Use as reference for other apps');
    } else if (score >= 80) {
      console.log('✓ GOOD: Test quality is solid');
      console.log('   → Minor improvements possible');
      console.log('   → Plan refactoring for next sprint');
    } else if (score >= 70) {
      console.log('⚠️  ACCEPTABLE: Test quality needs attention');
      console.log('   → Schedule refactoring within 2 weeks');
      console.log('   → Focus on: ' + this.getTopIssues().join(', '));
    } else {
      console.log('🔴 CRITICAL: Test quality is below acceptable');
      console.log('   → Immediate refactoring required');
      console.log('   → Top issues: ' + this.getTopIssues().join(', '));
    }

    if (this.results.dependencyImpactScore < -5) {
      console.log('\n⚠️  DEPENDENCY IMPACT: Libraries are pulling quality DOWN');
      console.log('   → Refactor weak dependencies first:');
      for (const dep of this.results.dependencies.sort((a, b) => a.score - b.score).slice(0, 3)) {
        console.log(`     • ${dep.name} (${dep.score.toFixed(1)}/100)`);
      }
    } else if (this.results.dependencyImpactScore > 5) {
      console.log('\n✅ DEPENDENCY IMPACT: Libraries are pulling quality UP');
      console.log('   → Learn from these high-quality libraries');
    }

    console.log('\n');
  }

  /**
   * Get top issues to fix
   */
  getTopIssues() {
    const issues = [];
    const ap = this.results.entity.antiPatterns;

    if (ap.onlyTruthy > 0) issues.push(`${ap.onlyTruthy} shallow tests`);
    if (ap.emptyMocks > 0) issues.push(`${ap.emptyMocks} empty mocks`);
    if (ap.skipPattern > 0) issues.push(`${ap.skipPattern} skipped tests`);

    return issues.slice(0, 3);
  }

  /**
   * Get letter grade
   */
  getGrade(score) {
    if (score >= 95) return 'A+';
    if (score >= 90) return 'A';
    if (score >= 85) return 'A-';
    if (score >= 80) return 'B+';
    if (score >= 75) return 'B';
    if (score >= 70) return 'B-';
    if (score >= 65) return 'C+';
    if (score >= 60) return 'C';
    if (score >= 55) return 'C-';
    if (score >= 50) return 'D+';
    if (score >= 45) return 'D';
    return 'F';
  }

  /**
   * Get CSS class for status
   */
  getStatusClass(score) {
    if (score >= 80) return 'status-good';
    if (score >= 65) return 'status-warning';
    return 'status-danger';
  }

  /**
   * Draw ASCII score bar
   */
  drawScoreBar(score) {
    const filled = Math.round(score / 5);
    const empty = 20 - filled;
    const bar = '█'.repeat(filled) + '░'.repeat(empty);
    return `${bar} ${score.toFixed(1)}/100`;
  }

  /**
   * Get PR gating recommendation
   */
  getPRGatingRecommendation(score) {
    const threshold = this.options.threshold || CONFIG.THRESHOLD.ACCEPTABLE;

    if (score >= threshold) {
      return `### ✅ PR GATE: PASS
Score ${score.toFixed(1)} >= Threshold ${threshold}  
This PR is safe to merge from test quality perspective.`;
    } else {
      const gap = (threshold - score).toFixed(1);
      return `### ❌ PR GATE: BLOCK
Score ${score.toFixed(1)} < Threshold ${threshold} (Gap: ${gap} points)  
**Action Required**: Improve tests before merging.

**Refactoring Priorities**:
1. ${this.getTopIssues()[0] || 'General test improvement'}
2. ${this.getTopIssues()[1] || 'Add error case tests'}
3. ${this.getTopIssues()[2] || 'Replace empty mocks'}`;
    }
  }

  /**
   * PR Gate Check: Analyze changed files and gate PR
   */
  async prGateCheck(repoRoot, baseBranch = 'main') {
    console.log('🚀 PR Gate Check Mode\n');

    try {
      // Get changed files
      const changedFiles = this.getChangedFiles(baseBranch);
      console.log(`📝 Found ${changedFiles.length} changed files\n`);

      // Group by app/lib
      const affectedEntities = this.groupByEntity(changedFiles);
      console.log(`🎯 Affected entities: ${Array.from(affectedEntities.keys()).join(', ')}\n`);

      // Analyze each affected entity
      const gateResults = [];

      for (const [entity, files] of affectedEntities) {
        console.log(`\n📊 Analyzing ${entity}...`);

        if (fs.existsSync(entity)) {
          await this.analyzeEntity(entity);

          const passed = this.results.aggregatedScore >= (this.options.threshold || CONFIG.THRESHOLD.ACCEPTABLE);
          gateResults.push({
            entity,
            score: this.results.aggregatedScore,
            passed,
            changedFiles: files
          });
        }
      }

      // Generate PR gate report
      this.generatePRGateReport(gateResults);

      // Exit with appropriate code
      const allPassed = gateResults.every(r => r.passed);
      process.exit(allPassed ? 0 : 1);

    } catch (err) {
      console.error('Error in PR gate check:', err.message);
      process.exit(1);
    }
  }

  /**
   * Get changed files between branches
   */
  getChangedFiles(baseBranch) {
    try {
      const output = execSync(
        `git diff --name-only ${baseBranch}...HEAD 2>/dev/null || echo ""`,
        { encoding: 'utf8' }
      );
      return output.trim().split('\n').filter(f => f && f.endsWith('.ts') && f.includes('src/'));
    } catch {
      return [];
    }
  }

  /**
   * Group changed files by entity (app or lib)
   */
  groupByEntity(files) {
    const entities = new Map();

    for (const file of files) {
      let entity = null;

      if (file.startsWith('apps/')) {
        const match = file.match(/^apps\/([^/]+)/);
        if (match) entity = `./apps/${match[1]}`;
      } else if (file.startsWith('libs/')) {
        const match = file.match(/^libs\/([^/]+\/[^/]+)/);
        if (match) entity = `./libs/${match[1]}`;
      }

      if (entity) {
        if (!entities.has(entity)) {
          entities.set(entity, []);
        }
        entities.get(entity).push(file);
      }
    }

    return entities;
  }

  /**
   * Generate PR gate report
   */
  generatePRGateReport(results) {
    const allPassed = results.every(r => r.passed);

    let report = '\n╔════════════════════════════════════════════════════════════════╗\n';
    report += '║                    PR GATE CHECK REPORT                          ║\n';
    report += '╚════════════════════════════════════════════════════════════════╝\n\n';

    for (const result of results) {
      const status = result.passed ? '✅ PASS' : '❌ FAIL';
      report += `${status} ${result.entity}: ${result.score.toFixed(1)}/100\n`;
    }

    report += '\n' + (allPassed ? '✅ All gates passed!' : '❌ Some gates failed. Please fix tests before merging.');

    console.log(report);

    // Write to file for CI/CD
    fs.writeFileSync('./pr-gate-report.json', JSON.stringify({
      timestamp: new Date().toISOString(),
      passed: allPassed,
      results
    }, null, 2));

    console.log('\n📄 Report saved to: ./pr-gate-report.json');
  }

  /**
   * Compare multiple entities
   */
  async compareMultiple(paths) {
    console.log(`\n📊 Comparing ${paths.length} entities...\n`);

    const results = [];

    for (const p of paths) {
      if (fs.existsSync(p)) {
        this.entityPath = path.resolve(p);
        this.detectEntityType();
        const analysis = await this.analyzeTests();
        results.push({
          name: this.entityName,
          score: analysis.aggregatedScore
        });
      }
    }

    // Sort by score
    results.sort((a, b) => b.score - a.score);

    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║                     COMPARISON RESULTS                          ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    for (const r of results) {
      console.log(`${r.name.padEnd(30)} ${r.score.toFixed(1).padStart(6)}/100 ${this.getGrade(r.score)}`);
    }

    console.log('\n');
  }
}

// ============================================================================
// CLI ENTRY POINT
// ============================================================================

async function main() {
  const args = process.argv.slice(2);

  const options = {
    path: null,
    threshold: CONFIG.THRESHOLD.ACCEPTABLE,
    prCheck: false,
    baseBranch: 'main'
  };

  // Parse arguments
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--path' && args[i + 1]) {
      options.path = args[++i];
    }
    if (args[i] === '--threshold' && args[i + 1]) {
      options.threshold = parseFloat(args[++i]);
    }
    if (args[i] === 'pr-check') {
      options.prCheck = true;
    }
    if (args[i] === '--base' && args[i + 1]) {
      options.baseBranch = args[++i];
    }
  }

  const analyzer = new IntelligentTestAnalyzer(options);
  await analyzer.run();
}

main().catch(err => {
  console.error('\n❌ Error:', err.message);
  process.exit(1);
});

module.exports = IntelligentTestAnalyzer;
