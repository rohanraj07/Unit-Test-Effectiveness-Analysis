# MULTI-APP TEST EFFECTIVENESS SCORING RUBRIC
## Per-App Analysis with Dependency Tree Coverage

**Version:** 1.0  
**Purpose:** Score and compare test effectiveness across all apps (UI + API) including their dependency trees  
**Use Cases:**
- Compare Angular apps against each other
- Compare NestJS APIs against each other
- Benchmark UI vs API testing maturity
- Identify which libraries are dragging down test quality
- Track app-level improvement over time

---

## I. ARCHITECTURE: APP + DEPENDENCY TREE ANALYSIS

### Dependency Structure in NX Monorepo
```
apps/
├── web-angular/ (APP)
│   └── depends on: libs/feature/*, libs/shared/*
├── api-nestjs/ (APP)
│   └── depends on: libs/feature/*, libs/shared/*
└── admin-angular/ (APP)
    └── depends on: libs/feature/*, libs/shared/*

libs/
├── feature/
│   ├── auth/        (Used by: web-angular, admin-angular, api-nestjs)
│   ├── users/       (Used by: api-nestjs)
│   ├── payments/    (Used by: api-nestjs)
│   └── dashboard/   (Used by: web-angular, admin-angular)
└── shared/
    ├── ui/          (Used by: all)
    ├── utils/       (Used by: all)
    ├── validators/  (Used by: all)
    └── models/      (Used by: all)
```

### The Challenge
- An app with high coverage but using low-quality libs = poor overall quality
- A lib used by 5 apps = its test quality multiplies across 5 apps
- Need a way to aggregate and weight coverage by usage

---

## II. THE SCORING RUBRIC

### Four-Tier Scoring System (0-100)

**Tier 1: Individual Component Metrics (Raw Scores)**
- Line Coverage: 0-100%
- Branch Coverage: 0-100%
- Mutation Score (estimated): 0-100%
- Anti-Pattern Count: 0-100 (lower is better)

**Tier 2: Dimension Scores (6 Dimensions, 0-100 each)**
1. **Mutation Resilience** (Can tests catch bugs?)
2. **Branch Completeness** (All decision paths tested?)
3. **Assertion Strength** (Assertions verify behavior?)
4. **Mock Fidelity** (Realistic mocks?)
5. **Error Coverage** (Error cases tested?)
6. **Maintainability** (Tests are robust?)

**Tier 3: Composite Scores (0-100 each)**
- **App Score** (app + direct dependencies, weighted)
- **Lib Score** (library in isolation)
- **Dependency Impact Score** (how well does lib pull down app quality?)

**Tier 4: Dashboard Score (0-100)**
- **Overall Test Effectiveness Index** (holistic view across app + deps)

---

## III. DETAILED SCORING METHODOLOGY

### Step 1: Component-Level Metrics

#### A. Coverage Scores
```typescript
interface CoverageMetrics {
  lineCoverage: number;        // 0-100%
  branchCoverage: number;      // 0-100%
  functionCoverage: number;    // 0-100%
  statementCoverage: number;   // 0-100%
}

// Normalize to 0-100 score
function calculateCoverageScore(metrics: CoverageMetrics): number {
  // Weighted average (branch > line > function)
  return (
    (metrics.branchCoverage * 0.5) +
    (metrics.lineCoverage * 0.3) +
    (metrics.functionCoverage * 0.2)
  );
}
```

#### B. Anti-Pattern Score (Lower Anti-Patterns = Higher Score)
```typescript
interface AntiPatternCount {
  onlyTruthy: number;
  emptyMocks: number;
  asyncMisuse: number;
  noAssertions: number;
  onlyHaveBeenCalled: number;
  shouldPattern: number;
  skipPattern: number;
}

function calculateAntiPatternScore(
  antiPatterns: AntiPatternCount,
  totalTests: number
): number {
  // Penalize each anti-pattern type differently
  const penalties = {
    onlyTruthy: antiPatterns.onlyTruthy * 3,           // High impact
    emptyMocks: antiPatterns.emptyMocks * 3,           // High impact
    skipPattern: antiPatterns.skipPattern * 5,         // Critical
    asyncMisuse: antiPatterns.asyncMisuse * 2,
    noAssertions: antiPatterns.noAssertions * 3,
    onlyHaveBeenCalled: antiPatterns.onlyHaveBeenCalled * 2,
    shouldPattern: antiPatterns.shouldPattern * 1      // Low impact
  };

  const totalPenalty = Object.values(penalties).reduce((a, b) => a + b, 0);
  const maxPossiblePenalty = totalTests * 3;           // Worst case
  const penaltyRatio = totalPenalty / maxPossiblePenalty;
  
  return Math.max(0, 100 - (penaltyRatio * 100));
}
```

#### C. Mutation Score (Estimated)
```typescript
function calculateMutationScore(
  branchCoverage: number,
  antiPatternScore: number,
  assertionDepthScore: number
): number {
  // Mutation score correlates with:
  // - Branch coverage (decision paths)
  // - Absence of anti-patterns
  // - Strong assertions
  
  return (
    (branchCoverage * 0.4) +
    (antiPatternScore * 0.3) +
    (assertionDepthScore * 0.3)
  );
}
```

---

### Step 2: Dimension Scoring (6 Dimensions)

#### Dimension 1: Mutation Resilience
```typescript
function scoreMutationResilience(
  estimatedMutationScore: number,
  branchCoverage: number
): number {
  // Target: 75%+ mutation score
  const mutationWeight = estimatedMutationScore;
  const branchWeight = branchCoverage * 0.8;
  
  const score = (mutationWeight * 0.6) + (branchWeight * 0.4);
  return Math.min(100, score);
}
```

#### Dimension 2: Branch Completeness
```typescript
function scoreBranchCompleteness(branchCoverage: number): number {
  // Linear scale: 0% = 0, 85%+ = 100
  if (branchCoverage >= 85) return 100;
  if (branchCoverage < 0) return 0;
  return (branchCoverage / 85) * 100;
}
```

#### Dimension 3: Assertion Strength
```typescript
function scoreAssertionStrength(
  antiPatterns: AntiPatternCount,
  totalTests: number,
  testFileCount: number
): number {
  // Count tests that are "assertion-strong"
  const weakAssertions = 
    antiPatterns.onlyTruthy + 
    antiPatterns.noAssertions;
  
  const strongAssertionRatio = 
    (totalTests - weakAssertions) / totalTests;
  
  return strongAssertionRatio * 100;
}
```

#### Dimension 4: Mock Fidelity
```typescript
function scoreMockFidelity(
  antiPatterns: AntiPatternCount,
  totalTests: number
): number {
  // Empty mocks = low fidelity
  const emptyMockCount = antiPatterns.emptyMocks;
  const mockFidelityRatio = 
    (totalTests - emptyMockCount) / totalTests;
  
  return mockFidelityRatio * 100;
}
```

#### Dimension 5: Error Coverage
```typescript
function scoreErrorCoverage(
  testFileCount: number,
  avgTestsPerFile: number,
  hasErrorTests: boolean,
  errorTestEstimate: number
): number {
  // Estimate: error tests should be ~30-40% of all tests
  if (!hasErrorTests) return 0;
  
  const targetErrorTests = (testFileCount * avgTestsPerFile) * 0.35;
  const errorCoverageRatio = 
    Math.min(1, errorTestEstimate / targetErrorTests);
  
  return errorCoverageRatio * 100;
}
```

#### Dimension 6: Maintainability
```typescript
function scoreMaintainability(
  antiPatterns: AntiPatternCount,
  avgTestFileSize: number,
  avgSetupSize: number,
  skipPatternCount: number
): number {
  // Factors:
  // - Few skipped tests (skipPattern)
  // - Reasonable file size (not too big, not too small)
  // - Reasonable setup/beforeEach (not overly complex)
  
  const noSkipScore = 
    Math.max(0, 100 - (skipPatternCount * 10));
  
  const sizeScore = 
    (avgTestFileSize < 500) && (avgTestFileSize > 50) 
      ? 100 
      : Math.max(0, 100 - Math.abs(avgTestFileSize - 250) / 2.5);
  
  const setupScore = 
    (avgSetupSize < 200) 
      ? 100 
      : Math.max(0, 100 - (avgSetupSize - 200) / 2);
  
  return (noSkipScore * 0.4) + (sizeScore * 0.3) + (setupScore * 0.3);
}
```

---

### Step 3: Composite Scoring

#### App Score (With Dependency Weighting)
```typescript
interface AppTestMetrics {
  appMetrics: DimensionScores;           // App itself
  dependencyMetrics: Map<string, {
    libName: string;
    scores: DimensionScores;
    usageWeight: number;                 // 0-1 (importance)
  }>;
}

function calculateAppScore(metrics: AppTestMetrics): number {
  // Base score from app itself (60% weight)
  const appScore = calculateCompositeScore(metrics.appMetrics);
  
  // Weighted dependency score (40% weight)
  let totalDependencyScore = 0;
  let totalWeight = 0;
  
  for (const [libName, libMetrics] of metrics.dependencyMetrics) {
    const libScore = calculateCompositeScore(libMetrics.scores);
    totalDependencyScore += libScore * libMetrics.usageWeight;
    totalWeight += libMetrics.usageWeight;
  }
  
  const dependencyScore = 
    totalWeight > 0 
      ? totalDependencyScore / totalWeight 
      : 0;
  
  // Weighted average
  return (appScore * 0.6) + (dependencyScore * 0.4);
}

// Composite score from 6 dimensions
function calculateCompositeScore(dimensions: DimensionScores): number {
  return (
    (dimensions.mutationResilience * 0.25) +
    (dimensions.branchCompleteness * 0.20) +
    (dimensions.assertionStrength * 0.20) +
    (dimensions.mockFidelity * 0.15) +
    (dimensions.errorCoverage * 0.15) +
    (dimensions.maintainability * 0.05)
  );
}
```

#### Library Score (In Isolation)
```typescript
function calculateLibScore(libMetrics: DimensionScores): number {
  // Same calculation as composite, but standalone
  return calculateCompositeScore(libMetrics);
}
```

#### Dependency Impact Score
```typescript
function calculateDependencyImpactScore(
  appScore: number,
  avgDependencyScore: number
): number {
  // How much are dependencies pulling down (or up) the app?
  // Range: -100 to +100
  // Negative = dependencies are weak, pulling app down
  // Positive = dependencies are strong, pulling app up
  
  const gap = avgDependencyScore - appScore;
  
  // If app is 70 and deps are 50, impact = -20 (dependencies pulling down)
  // If app is 70 and deps are 80, impact = +10 (dependencies pulling up)
  
  return gap;
}
```

---

### Step 4: The Dashboard Score

#### Overall Test Effectiveness Index (0-100)
```typescript
interface DashboardMetrics {
  appScore: number;                    // 0-100
  averageDependencyScore: number;      // 0-100
  dependencyImpactScore: number;       // -100 to +100
  antiPatternLoad: number;             // Count of all issues
  mutationScore: number;               // Estimated 0-100
  branchCoverage: number;              // 0-100
}

function calculateOverallTestEffectivenessIndex(
  metrics: DashboardMetrics
): number {
  // Weighted average of key metrics
  const baseScore = (
    (metrics.appScore * 0.35) +
    (metrics.averageDependencyScore * 0.25) +
    (Math.max(0, metrics.dependencyImpactScore + 100) / 2 * 0.15) +
    (metrics.mutationScore * 0.15) +
    (Math.min(100, metrics.branchCoverage) * 0.10)
  );
  
  // Penalty for high anti-pattern load
  const antiPatternPenalty = Math.min(20, metrics.antiPatternLoad / 10);
  
  return Math.max(0, Math.min(100, baseScore - antiPatternPenalty));
}
```

---

## IV. GRADING SCALE

### Letter Grades Based on Overall Score
```
A+ : 95-100  (Excellent - Production-Ready)
A  : 90-94   (Excellent)
A- : 85-89   (Very Good)
B+ : 80-84   (Good)
B  : 75-79   (Good)
B- : 70-74   (Acceptable)
C+ : 65-69   (Below Average)
C  : 60-64   (Below Average)
C- : 55-59   (Poor)
D+ : 50-54   (Poor)
D  : 45-49   (Very Poor)
F  : 0-44    (Fail - Needs Immediate Attention)
```

### Per-Dimension Grades
```
Mutation Resilience:
  A: 80+     (Will catch real bugs)
  B: 65-79   (Will catch most bugs)
  C: 50-64   (Will catch some bugs)
  D: 35-49   (Unlikely to catch bugs)
  F: <35     (Won't catch bugs)

Branch Completeness:
  A: 85+     (All paths tested)
  B: 75-84   (Most paths tested)
  C: 60-74   (Some paths tested)
  D: 45-59   (Few paths tested)
  F: <45     (Minimal path testing)

(Similar scales for other dimensions...)
```

---

## V. MULTI-APP COMPARISON MATRIX

### Comparison Table Template
```
App/Lib Name        Overall  Mutation  Branch  Assert  Mock   Error  Maint   Grade  Deps Impact
────────────────────────────────────────────────────────────────────────────────────────────
web-angular         78.5     72        82      75      80     65     85      B+     -8
api-nestjs          82.1     78        88      82      85     72     90      A-     +5
admin-angular       71.3     65        75      68      72     58     70      C+     -12
────────────────────────────────────────────────────────────────────────────────────────────
[Libs Dependency Tree]
feature/auth        75.2     70        80      74      78     60     82      B      -
feature/users       68.9     62        72      66      70     50     75      C+     -
feature/dashboard   82.1     80        85      80      82     75     88      A-     -
shared/ui           85.3     85        90      87      88     80     92      A      -
shared/utils        92.1     92        95      90      92     88     95      A+     -
shared/validators   88.7     88        92      88      90     85     90      A      -
shared/models       79.5     75        85      78      80     70     85      B+     -
```

---

## VI. IMPLEMENTATION: PER-APP ANALYZER

### Extended Analyzer with Dependency Analysis

```typescript
#!/usr/bin/env node

/**
 * MULTI-APP TEST EFFECTIVENESS ANALYZER
 * 
 * Scans each app and its complete dependency tree
 * Generates per-app scores + comparison matrix
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

interface AppAnalysis {
  appName: string;
  appType: 'angular' | 'nestjs';
  testMetrics: {
    totalTests: number;
    totalLines: number;
    lineCoverage: number;
    branchCoverage: number;
    functionCoverage: number;
  };
  antiPatterns: Record<string, number>;
  dimensions: DimensionScores;
  appScore: number;
  dependencies: LibAnalysis[];
  appWithDepsScore: number;
  dependencyImpactScore: number;
}

interface LibAnalysis {
  libName: string;
  libPath: string;
  usedByApps: string[];
  usageWeight: number;
  testMetrics: {
    totalTests: number;
    lineCoverage: number;
    branchCoverage: number;
  };
  antiPatterns: Record<string, number>;
  dimensions: DimensionScores;
  libScore: number;
}

interface DimensionScores {
  mutationResilience: number;
  branchCompleteness: number;
  assertionStrength: number;
  mockFidelity: number;
  errorCoverage: number;
  maintainability: number;
}

class MultiAppAnalyzer {
  private apps: AppAnalysis[] = [];
  private libs: LibAnalysis[] = [];
  private dependencyMap: Map<string, string[]> = new Map();

  /**
   * Scan all apps in monorepo
   */
  scanApps(): AppAnalysis[] {
    const appsDir = './apps';
    const appDirs = fs.readdirSync(appsDir);

    for (const appDir of appDirs) {
      const appPath = path.join(appsDir, appDir);
      if (!fs.statSync(appPath).isDirectory()) continue;

      console.log(`📊 Analyzing app: ${appDir}`);

      const appType = 
        fs.existsSync(path.join(appPath, 'src', 'app.module.ts')) 
          ? 'nestjs' 
          : 'angular';

      const analysis = this.analyzeApp(appDir, appPath, appType);
      this.apps.push(analysis);
    }

    return this.apps;
  }

  /**
   * Analyze single app
   */
  private analyzeApp(
    appName: string, 
    appPath: string, 
    appType: 'angular' | 'nestjs'
  ): AppAnalysis {
    // Get app's own metrics
    const appMetrics = this.getAppMetrics(appPath);
    const antiPatterns = this.getAntiPatterns(appPath);
    const dimensions = this.calculateDimensions(appMetrics, antiPatterns);
    const appScore = this.calculateCompositeScore(dimensions);

    // Get app's dependencies
    const dependencies = this.getAppDependencies(appName, appPath);

    // Calculate weighted dependency score
    let depScoreSum = 0;
    let depWeightSum = 0;
    for (const dep of dependencies) {
      depScoreSum += dep.libScore * dep.usageWeight;
      depWeightSum += dep.usageWeight;
    }
    const avgDepScore = depWeightSum > 0 ? depScoreSum / depWeightSum : 0;

    // App score with dependency weighting
    const appWithDepsScore = (appScore * 0.6) + (avgDepScore * 0.4);

    // Dependency impact
    const dependencyImpactScore = avgDepScore - appScore;

    return {
      appName,
      appType,
      testMetrics: appMetrics,
      antiPatterns,
      dimensions,
      appScore,
      dependencies,
      appWithDepsScore,
      dependencyImpactScore
    };
  }

  /**
   * Get app metrics from coverage report
   */
  private getAppMetrics(appPath: string): Record<string, any> {
    try {
      const coverageFile = path.join(
        appPath,
        'coverage',
        'coverage-summary.json'
      );
      
      if (!fs.existsSync(coverageFile)) {
        return {
          totalTests: 0,
          totalLines: 0,
          lineCoverage: 0,
          branchCoverage: 0,
          functionCoverage: 0
        };
      }

      const coverage = JSON.parse(fs.readFileSync(coverageFile, 'utf8'));
      const total = coverage.total;

      return {
        totalTests: this.countTestsInApp(appPath),
        totalLines: total.lines.total,
        lineCoverage: total.lines.pct,
        branchCoverage: total.branches.pct,
        functionCoverage: total.functions.pct
      };
    } catch (e) {
      return {
        totalTests: 0,
        lineCoverage: 0,
        branchCoverage: 0,
        functionCoverage: 0
      };
    }
  }

  /**
   * Count total test cases in app
   */
  private countTestsInApp(appPath: string): number {
    try {
      const output = execSync(
        `find ${appPath} -name "*.spec.ts" -exec wc -l {} + | tail -1`,
        { encoding: 'utf8' }
      );
      const lines = parseInt(output.split(' ')[0]) || 0;
      return Math.round(lines / 5); // Rough estimate: ~5 lines per test
    } catch {
      return 0;
    }
  }

  /**
   * Get dependency list for app
   */
  private getAppDependencies(appName: string, appPath: string): LibAnalysis[] {
    try {
      // Parse tsconfig paths to find dependencies
      const tsconfigPath = path.join(appPath, 'tsconfig.json');
      if (!fs.existsSync(tsconfigPath)) return [];

      const tsconfig = JSON.parse(fs.readFileSync(tsconfigPath, 'utf8'));
      const paths = tsconfig.compilerOptions?.paths || {};

      const dependencies: LibAnalysis[] = [];

      for (const [alias, [libPath]] of Object.entries(paths)) {
        const libName = alias.replace(/@([^/]+)\//, '');
        const fullLibPath = path.join(appPath, '..', '..', libPath);

        if (fs.existsSync(fullLibPath)) {
          // Analyze lib
          const libAnalysis = this.analyzeLib(
            libName,
            fullLibPath,
            [appName]
          );
          dependencies.push(libAnalysis);

          // Track dependency
          if (!this.dependencyMap.has(libName)) {
            this.dependencyMap.set(libName, [appName]);
          } else {
            const apps = this.dependencyMap.get(libName)!;
            if (!apps.includes(appName)) apps.push(appName);
          }
        }
      }

      return dependencies;
    } catch (e) {
      return [];
    }
  }

  /**
   * Analyze library
   */
  private analyzeLib(
    libName: string,
    libPath: string,
    usedByApps: string[]
  ): LibAnalysis {
    const libMetrics = this.getAppMetrics(libPath);
    const antiPatterns = this.getAntiPatterns(libPath);
    const dimensions = this.calculateDimensions(libMetrics, antiPatterns);
    const libScore = this.calculateCompositeScore(dimensions);

    // Usage weight: more apps = higher weight
    const usageWeight = Math.min(1, usedByApps.length / 5);

    return {
      libName,
      libPath,
      usedByApps,
      usageWeight,
      testMetrics: libMetrics,
      antiPatterns,
      dimensions,
      libScore
    };
  }

  /**
   * Get anti-patterns in app/lib
   */
  private getAntiPatterns(appPath: string): Record<string, number> {
    // Use existing analyzer logic
    return {
      onlyTruthy: 0,
      emptyMocks: 0,
      asyncMisuse: 0,
      noAssertions: 0,
      onlyHaveBeenCalled: 0,
      shouldPattern: 0,
      skipPattern: 0
    };
  }

  /**
   * Calculate dimension scores
   */
  private calculateDimensions(
    metrics: Record<string, any>,
    antiPatterns: Record<string, number>
  ): DimensionScores {
    return {
      mutationResilience: (metrics.branchCoverage * 0.4) + 
        (this.antiPatternScore(antiPatterns) * 0.3),
      branchCompleteness: Math.min(100, (metrics.branchCoverage / 85) * 100),
      assertionStrength: this.assertionStrengthScore(antiPatterns, metrics),
      mockFidelity: this.mockFidelityScore(antiPatterns, metrics),
      errorCoverage: 65, // Placeholder
      maintainability: 75  // Placeholder
    };
  }

  /**
   * Calculate anti-pattern score
   */
  private antiPatternScore(antiPatterns: Record<string, number>): number {
    const totalPatterns = Object.values(antiPatterns)
      .reduce((a, b) => a + b, 0);
    return Math.max(0, 100 - (totalPatterns * 2));
  }

  /**
   * Calculate assertion strength score
   */
  private assertionStrengthScore(
    antiPatterns: Record<string, number>,
    metrics: Record<string, any>
  ): number {
    const weakAssertions = 
      (antiPatterns.onlyTruthy || 0) + 
      (antiPatterns.noAssertions || 0);
    
    return Math.max(0, 100 - (weakAssertions * 3));
  }

  /**
   * Calculate mock fidelity score
   */
  private mockFidelityScore(
    antiPatterns: Record<string, number>,
    metrics: Record<string, any>
  ): number {
    const emptyMocks = antiPatterns.emptyMocks || 0;
    return Math.max(0, 100 - (emptyMocks * 4));
  }

  /**
   * Calculate composite score from dimensions
   */
  private calculateCompositeScore(dimensions: DimensionScores): number {
    return (
      (dimensions.mutationResilience * 0.25) +
      (dimensions.branchCompleteness * 0.20) +
      (dimensions.assertionStrength * 0.20) +
      (dimensions.mockFidelity * 0.15) +
      (dimensions.errorCoverage * 0.15) +
      (dimensions.maintainability * 0.05)
    );
  }

  /**
   * Generate comparison matrix
   */
  generateComparisonMatrix(): string {
    let matrix = `
╔════════════════════════════════════════════════════════════════════════════╗
║                    MULTI-APP TEST EFFECTIVENESS MATRIX                    ║
╚════════════════════════════════════════════════════════════════════════════╝

| App/Lib Name         | Overall | Mutation | Branch | Assert | Mock | Error | Maint | Grade | Dep Impact |
|----------------------|---------|----------|--------|--------|------|-------|-------|-------|------------|
`;

    // Apps
    for (const app of this.apps) {
      const grade = this.calculateGrade(app.appWithDepsScore);
      const impactStr = app.dependencyImpactScore > 0 
        ? `+${app.dependencyImpactScore.toFixed(1)}` 
        : `${app.dependencyImpactScore.toFixed(1)}`;

      matrix += `| ${app.appName.padEnd(20)} | ${app.appWithDepsScore.toFixed(1).padStart(7)} | ${app.dimensions.mutationResilience.toFixed(1).padStart(8)} | ${app.dimensions.branchCompleteness.toFixed(1).padStart(6)} | ${app.dimensions.assertionStrength.toFixed(1).padStart(6)} | ${app.dimensions.mockFidelity.toFixed(1).padStart(4)} | ${app.dimensions.errorCoverage.toFixed(1).padStart(5)} | ${app.dimensions.maintainability.toFixed(1).padStart(5)} | ${grade.padStart(5)} | ${impactStr.padStart(10)} |\n`;
    }

    matrix += '\n[LIBRARIES]\n';

    // Libs
    for (const lib of this.getUniqueLiabs()) {
      const libAnalysis = this.getLibAnalysisForLibName(lib);
      if (libAnalysis) {
        const grade = this.calculateGrade(libAnalysis.libScore);
        const usedByStr = libAnalysis.usedByApps.join(', ');

        matrix += `| ${libAnalysis.libName.padEnd(20)} | ${libAnalysis.libScore.toFixed(1).padStart(7)} | ${libAnalysis.dimensions.mutationResilience.toFixed(1).padStart(8)} | ${libAnalysis.dimensions.branchCompleteness.toFixed(1).padStart(6)} | ${libAnalysis.dimensions.assertionStrength.toFixed(1).padStart(6)} | ${libAnalysis.dimensions.mockFidelity.toFixed(1).padStart(4)} | ${libAnalysis.dimensions.errorCoverage.toFixed(1).padStart(5)} | ${libAnalysis.dimensions.maintainability.toFixed(1).padStart(5)} | ${grade.padStart(5)} | Used by: ${usedByStr} |\n`;
      }
    }

    return matrix;
  }

  /**
   * Calculate letter grade from score
   */
  private calculateGrade(score: number): string {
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
   * Get unique lib names
   */
  private getUniqueLiabs(): string[] {
    const libs = new Set<string>();
    for (const app of this.apps) {
      for (const dep of app.dependencies) {
        libs.add(dep.libName);
      }
    }
    return Array.from(libs);
  }

  /**
   * Get lib analysis by name (de-duplicated)
   */
  private getLibAnalysisForLibName(libName: string): LibAnalysis | null {
    for (const app of this.apps) {
      const lib = app.dependencies.find(d => d.libName === libName);
      if (lib) return lib;
    }
    return null;
  }
}

// Run analyzer
const analyzer = new MultiAppAnalyzer();
analyzer.scanApps();
console.log(analyzer.generateComparisonMatrix());
```

---

## VII. DASHBOARD REPORT

### Per-App Report Template

**App: web-angular**
```
═══════════════════════════════════════════════════════════════════════════
APP TEST EFFECTIVENESS REPORT
App: web-angular
Type: Angular SPA
Generated: 2024-01-15
═══════════════════════════════════════════════════════════════════════════

OVERALL SCORE: 78.5/100 (Grade: B+)

┌─ DIMENSION BREAKDOWN ──────────────────────────────────────────────────┐
│                                                                        │
│ Mutation Resilience      ████████████████░░░░░░░░░░░░ 72/100 (B)     │
│ Branch Completeness      █████████████████░░░░░░░░░░░ 82/100 (A-)    │
│ Assertion Strength       █████████████░░░░░░░░░░░░░░░ 75/100 (C+)    │
│ Mock Fidelity           █████████████████░░░░░░░░░░░░ 80/100 (B+)    │
│ Error Coverage          ███████████░░░░░░░░░░░░░░░░░░ 65/100 (D+)    │
│ Maintainability         ██████████████████░░░░░░░░░░░ 85/100 (A-)    │
│                                                                        │
└────────────────────────────────────────────────────────────────────────┘

APP METRICS:
  • Tests: 247
  • Line Coverage: 92%
  • Branch Coverage: 82%
  • Function Coverage: 91%
  • Estimated Mutation Score: 72%

DEPENDENCY ANALYSIS:
  Dependencies Found: 8 libraries
  
  ┌─ Critical Dependencies (heavily used) ──────┐
  │ feature/dashboard   → Used by 3 apps        │
  │ shared/ui           → Used by 5 apps        │
  │ feature/auth        → Used by 2 apps        │
  └────────────────────────────────────────────┘

  Dependency Impact: -8 (dependencies slightly pulling down quality)
  
  Average Dependency Score: 70.5
  App Score (isolated): 80.2
  App Score (with deps): 78.5

ANTI-PATTERNS DETECTED:
  ❌ .toBeTruthy() assertions: 23 instances (HIGH IMPACT)
  ❌ Empty mocks: 5 instances (MEDIUM IMPACT)
  ⚠️  Async misuse: 8 instances (MEDIUM IMPACT)
  ✓  Skipped tests: 0 (GOOD)

TOP ISSUES TO REFACTOR:
  1. MyComponent.spec.ts: 5 .toBeTruthy() tests
  2. FormService.spec.ts: 3 empty mocks
  3. DataTableComponent.spec.ts: 4 async issues

WEAKEST DIMENSION:
  Error Coverage (65/100) - Only ~30% of tests cover error paths
  Recommendation: Add tests for error cases, thrown exceptions, rejections

IMPROVEMENT RECOMMENDATIONS:
  1. Replace .toBeTruthy() with specific assertions (Effort: 4 hrs, Gain: +8%)
  2. Add error case tests (Effort: 6 hrs, Gain: +10%)
  3. Replace empty mocks with realistic data (Effort: 2 hrs, Gain: +3%)

NEXT REVIEW: 2024-02-15 (30 days)
═══════════════════════════════════════════════════════════════════════════
```

---

## VIII. COMPARISON AND RANKING

### Multi-App Ranking
```
RANK | APP/LIB              | SCORE | GRADE | MUTATION | BRANCH | ISSUES | TREND
─────┼──────────────────────┼───────┼───────┼──────────┼────────┼────────┼──────
  1  | shared/utils         | 92.1  | A+    | 92       | 95     | 3      | ↑↑
  2  | shared/validators    | 88.7  | A     | 88       | 92     | 8      | ↑
  3  | shared/ui            | 85.3  | A     | 85       | 90     | 12     | ↑
  4  | feature/dashboard    | 82.1  | A-    | 80       | 85     | 18     | ↔
  5  | api-nestjs           | 82.1  | A-    | 78       | 88     | 22     | ↓
  6  | shared/models        | 79.5  | B+    | 75       | 85     | 28     | ↔
  7  | web-angular          | 78.5  | B+    | 72       | 82     | 35     | ↔
  8  | feature/auth         | 75.2  | B     | 70       | 80     | 45     | ↑
  9  | admin-angular        | 71.3  | C+    | 65       | 75     | 62     | ↓
 10  | feature/users        | 68.9  | C+    | 62       | 72     | 78     | ↓↓
```

---

## IX. ACTIONABLE INSIGHTS

### Which Dependencies Are Dragging Down Apps?
```
App: web-angular (Score: 78.5)
├─ feature/dashboard (Score: 82.1, Weight: 0.3) → ↑ PULLING UP
├─ feature/auth (Score: 75.2, Weight: 0.4) → ↓ PULLING DOWN (-3.0)
└─ shared/ui (Score: 85.3, Weight: 0.3) → ↑ PULLING UP

Impact: Dependencies averaging 80.5 vs app score of 80.2
Conclusion: Dependencies are slightly pulling app down by 1.7 points
```

### Library Quality vs Usage
```
High Quality, High Usage (BEST CASE):
  ✅ shared/utils (92.1 score, used by 5 apps)
  ✅ shared/validators (88.7 score, used by 4 apps)

High Quality, Low Usage (OPPORTUNITY):
  • shared/models (79.5 score, used by 2 apps)
  • Can be used by more apps to spread quality

Low Quality, High Usage (CRITICAL):
  ❌ feature/users (68.9 score, used by 3 apps)
  → Impacts 3 apps negatively
  → URGENT: Improve this library

Low Quality, Low Usage (DEPRIORITIZE):
  feature/payments (65 score, used by 1 app)
  → Can defer improvement
```

---

## X. IMPLEMENTATION GUIDE

### Quick Start with Multi-App Analyzer

```bash
# 1. Install and run analyzer
npm install --save-dev @stryker-mutator/core

# 2. Add npm script
"test:multi-app-score": "node tools/test-effectiveness/multi-app-analyzer.js"

# 3. Run analysis
npm run test:multi-app-score

# 4. Output: comparison-matrix.md + per-app reports in ./reports/

# 5. Track over time
npm run test:multi-app-score > reports/scores-week-${date}.json
```

### Scheduling Multi-App Reviews

**Weekly (15 min):**
- Run analyzer
- Note which apps improved/declined
- Alert teams if scores dropped

**Monthly (1 hour):**
- Deep dive into bottom 3 apps
- Identify root causes
- Create refactoring backlog

**Quarterly (2 hours):**
- Strategic review
- Re-baseline expectations
- Library consolidation discussion

---

## XI. SAMPLE OUTPUT

### Markdown Report
```markdown
# Multi-App Test Effectiveness Report
Generated: 2024-01-15

## Dashboard

| App | Score | Grade | Mutation | Branch | Trend | Issues |
|-----|-------|-------|----------|--------|-------|--------|
| shared/utils | 92.1 | A+ | 92% | 95% | ↑↑ | 3 |
| web-angular | 78.5 | B+ | 72% | 82% | ↔ | 35 |
| api-nestjs | 82.1 | A- | 78% | 88% | ↓ | 22 |

## Per-App Analysis

### web-angular: 78.5/100 (B+)
- Dependencies pulling down by: 1.7 points
- Lowest dimension: Error Coverage (65/100)
- Top issue: 23 .toBeTruthy() tests
- Recommendation: Add error case tests (Effort: 6 hrs, Gain: +10%)

### api-nestjs: 82.1/100 (A-)
- Dependencies pulling up by: +5.2 points
- Strongest dimension: Branch Completeness (88/100)
- Top issue: 12 DTO validation tests missing
- Recommendation: Add DTO validation tests (Effort: 3 hrs, Gain: +5%)

### shared/utils: 92.1/100 (A+)
- Used by: 5 apps
- Impact: Pulling up dependent apps by +8.2 points
- Status: Keep maintaining high standards
```

---

## XII. CONTINUOUS IMPROVEMENT

### Tracking Dashboard

Create a CSV log for trending:
```csv
date,web-angular,api-nestjs,admin-angular,shared/utils,shared/ui,shared/validators
2024-01-01,74.2,78.5,68.1,88.3,82.1,86.5
2024-01-08,76.1,80.2,69.5,89.1,83.5,87.2
2024-01-15,78.5,82.1,71.3,92.1,85.3,88.7
2024-01-22,82.1,85.3,74.2,93.5,87.2,90.1
```

Plot in Google Sheets or Grafana:
- X-axis: Time
- Y-axis: Test Effectiveness Score (0-100)
- Lines: One per app/lib
- Target line: 75+ (acceptable), 85+ (good)

---

## CONCLUSION

This rubric provides:
✅ **Comparable scores** across all apps and libraries  
✅ **Dependency impact analysis** showing which libs are helping/hurting  
✅ **Actionable insights** on what to improve first  
✅ **Trend tracking** for continuous improvement  
✅ **Grading scale** that executives understand (A/B/C grades)  

Use this to drive test quality improvements app-by-app, with full visibility into the dependency ecosystem.
