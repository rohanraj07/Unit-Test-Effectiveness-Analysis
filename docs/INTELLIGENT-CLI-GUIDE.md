# INTELLIGENT TEST EFFECTIVENESS CLI TOOL
## Per-App/Per-Lib Analysis with Auto-Dependency Detection & PR Gating

**Version:** 1.0  
**Purpose:** One-tool solution for analyzing any app/lib with smart dependency detection and CI/CD PR gating

---

## QUICK START

### Installation
```bash
cp test-effectiveness-cli.js ./tools/test-effectiveness/
chmod +x ./tools/test-effectiveness/test-effectiveness-cli.js
```

### Add npm Scripts
```json
{
  "scripts": {
    "test:analyze": "node ./tools/test-effectiveness/test-effectiveness-cli.js",
    "test:analyze:app": "node ./tools/test-effectiveness/test-effectiveness-cli.js analyze --path",
    "test:pr-gate": "node ./tools/test-effectiveness/test-effectiveness-cli.js pr-check --base main"
  }
}
```

### Usage Examples

```bash
# Interactive mode (asks which app/lib)
npm run test:analyze

# Direct analysis of app
node test-effectiveness-cli.js analyze --path ./apps/web-angular

# Direct analysis of lib
node test-effectiveness-cli.js analyze --path ./libs/shared/ui

# PR gating (analyzes changed files)
npm run test:pr-gate

# Custom threshold
node test-effectiveness-cli.js analyze --path ./apps/api-nestjs --threshold 80
```

---

## HOW IT WORKS

### Smart Detection Flow
```
User Input: ./apps/web-angular
  ↓
Auto-Detect: Angular APP
  ↓
Read tsconfig.json
  ↓
Find Dependencies:
  • feature/auth
  • feature/dashboard
  • shared/ui
  • shared/utils
  ↓
Analyze All (1 app + 4 libs)
  ↓
Generate Reports (MD + JSON + HTML)
```

### Three Modes

1. **Interactive** - User prompted for which entity to analyze
2. **CLI** - Direct path argument, no prompts
3. **PR Gate** - Auto-detects changed files, gates PR if score low

---

## WHAT YOU GET

### For Each Entity Analysis:
- ✅ Overall score (0-100) with letter grade (A+ to F)
- ✅ Dependency analysis (which libs help/hurt)
- ✅ Coverage metrics (line, branch, function)
- ✅ Anti-pattern detection (.toBeTruthy, empty mocks, etc.)
- ✅ Actionable guidance (what to fix first)
- ✅ PR gating recommendation (pass/fail)

### Reports Generated:
- `report.md` - Human-readable markdown
- `report.json` - Machine-readable for CI/CD
- `report.html` - Browser-viewable

---

## UNDERSTANDING SCORES

### Letter Grades
```
A+ (95-100)  ✅ Excellent - Production-Ready
A  (90-94)   ✅ Excellent
A- (85-89)   ✅ Very Good
B+ (80-84)   ✓  Good
B  (75-79)   ✓  Good (minimum acceptable)
B- (70-74)   ✓  Acceptable
C+ (65-69)   ⚠️  Below Average
C  (60-64)   ⚠️  Below Average
F  (<50)     🔴 Unacceptable
```

### Dependency Impact
```
Positive (+5): Dependencies PULLING UP quality
  • Dependencies scoring 85, app scoring 80
  • Result: App benefits from good dependencies
  • Action: Learn from dependencies, maintain quality

Negative (-8): Dependencies PULLING DOWN quality
  • Dependencies scoring 70, app scoring 80
  • Result: App held back by weak dependencies
  • Action: Refactor weak dependencies first
```

---

## PR GATING WORKFLOW

### How It Works
```
Developer pushes to GitHub
  ↓
Action triggers: npm run test:pr-gate
  ↓
Tool detects changed files:
  ✓ apps/web-angular/src/component.ts
  ✓ libs/feature/auth/src/service.ts
  ✓ libs/shared/ui/src/button.component.ts
  ↓
Maps to entities:
  ✓ ./apps/web-angular
  ✓ ./libs/feature/auth
  ✓ ./libs/shared/ui
  ↓
Analyzes each entity
  ↓
Compares to threshold (default: 75):
  ✓ web-angular: 78.5 >= 75 → ✅ PASS
  ✓ feature/auth: 68.9 >= 75 → ❌ FAIL
  ✓ shared/ui: 85.3 >= 75 → ✅ PASS
  ↓
Gate result: PR BLOCKED (feature/auth failed)
  ↓
Comments on PR with guidance:
  "feature/auth score dropped to 68.9 (threshold: 75)
   Top issues: 12 .toBeTruthy assertions, 3 empty mocks
   Fix and push again to unblock PR"
```

### GitHub Actions Setup

**.github/workflows/test-gate.yml:**
```yaml
name: Test Effectiveness Gate

on: [pull_request]

jobs:
  test-gate:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
        with:
          fetch-depth: 0
      
      - uses: actions/setup-node@v3
        with:
          node-version: '18'
      
      - run: npm ci
      
      - run: npm test -- --coverage
      
      - run: npm run test:pr-gate -- --base origin/main
      
      - name: Comment PR with Results
        if: always()
        uses: actions/github-script@v6
        with:
          script: |
            const fs = require('fs');
            const report = JSON.parse(fs.readFileSync('./pr-gate-report.json', 'utf8'));
            
            let comment = '## 🧪 Test Effectiveness Gate\n\n';
            for (const r of report.results) {
              const emoji = r.passed ? '✅' : '❌';
              comment += `${emoji} ${r.entity}: ${r.score.toFixed(1)}/100\n`;
            }
            
            github.rest.issues.createComment({
              issue_number: context.issue.number,
              body: comment
            });
```

---

## WORKFLOWS

### Daily Development
```
1. Make changes to web-angular
2. Run: npm run test:analyze:app -- ./apps/web-angular
3. See report: Score 82, all good
4. Review guidance for minor improvements
5. Fix 2 empty mocks (5 min improvement)
6. Score now 84
7. Commit with confidence
```

### Code Review
```
Developer creates PR
  ↓
CI/CD runs PR gate automatically
  ↓
If gate passes: Reviewer trusts test quality
If gate fails: Comment explains what to fix

Result: Objective metric removes subjectivity
```

### Library Dependency Management
```
Refactor shared/ui (score 75 → 88)
  ↓
PR gate detects change in shared/ui
  ↓
Also checks apps using shared/ui:
  • web-angular
  • admin-angular
  • portal-angular
  ↓
Report shows: "Refactoring shared/ui improves 3 dependent apps"
```

---

## CONFIGURATION

### Thresholds
```javascript
// Default thresholds (in code)
const CONFIG = {
  THRESHOLD: {
    CRITICAL: 95,      // A+ - Maintain
    GOOD: 85,          // A/A- - Target
    ACCEPTABLE: 75,    // B - Minimum (PR gate)
    POOR: 65,          // C - Warning
    CRITICAL_LOW: 50   // D/F - Block PR
  }
};

// Override via CLI
node test-effectiveness-cli.js analyze --path ./apps/web-angular --threshold 80
```

### Library Weights
```javascript
// How library score affects app score
const weights = {
  SHARED_LIB: 0.9,    // Critical (used by many)
  FEATURE_LIB: 0.8,   // Important (feature-specific)
  APP: 1.0            // Primary entity
};

// Example: shared/ui score weighted more heavily
// because it's used by more apps
```

---

## TROUBLESHOOTING

### "Could not determine entity type"
**Cause:** Path doesn't contain /apps/ or /libs/, or missing tsconfig.json  
**Fix:**
```bash
# Ensure path structure
ls -la ./apps/web-angular/tsconfig.json
ls -la ./libs/shared/ui/tsconfig.json

# Add tsconfig.json if missing
touch ./apps/web-angular/tsconfig.json
```

### "No coverage data found"
**Cause:** Haven't run tests with coverage  
**Fix:**
```bash
npm test -- --coverage
npm run test:analyze:app -- ./apps/web-angular
```

### "Dependencies not detected"
**Cause:** tsconfig.json paths not found  
**Fix:**
```bash
# Check paths in tsconfig
cat apps/web-angular/tsconfig.json | grep -A 5 '"paths"'

# Should look like:
# "@feature/auth": ["libs/feature/auth/src/index.ts"]
# "@shared/ui": ["libs/shared/ui/src/index.ts"]
```

### PR gate not blocking
**Cause:** GitHub Action doesn't exit with non-zero code  
**Fix:**
```yaml
# Make sure action fails on gate failure
- name: PR Gate
  run: npm run test:pr-gate -- --base origin/main
  # Don't add "continue-on-error: true"
```

---

## BEST PRACTICES

### ✅ DO
- Run analyzer before committing (catch issues locally)
- Use PR gate in CI/CD (catch before merge)
- Set reasonable threshold (75 for apps, 85 for shared libs)
- Celebrate score improvements
- Share reports with team weekly
- Use dependency impact to prioritize refactoring

### ❌ DON'T
- Set threshold too high (unrealistic)
- Ignore PR gate failures
- Manually bypass gate (defeats purpose)
- Compare all apps to same standard (UI vs API different)
- Use only as metric (combine with velocity, bugs, etc.)

---

## DEVELOPER GUIDANCE

### Tool Output Examples

#### Excellent (Score 92)
```
✅ EXCELLENT: Test quality is production-ready
   → Maintain current standards
   → Use as reference for other apps
   → Action: None needed
```

#### Good (Score 82)
```
✓ GOOD: Test quality is solid
  → Minor improvements possible
  → Plan refactoring for next sprint
  → Action: Optional improvements
```

#### Acceptable (Score 76)
```
⚠️  ACCEPTABLE: Test quality needs attention
   → Schedule refactoring within 2 weeks
   → Focus on: 23 shallow tests, 5 empty mocks
   → Action: Add to sprint backlog
```

#### Poor (Score 62)
```
🔴 CRITICAL: Test quality is below acceptable
   → Immediate refactoring required
   → Top issues: Skipped tests, async problems
   → Action: Urgent, block PR or merge
```

---

## INTEGRATION CHECKLIST

### Setup
- [ ] Copy `test-effectiveness-cli.js` to `./tools/test-effectiveness/`
- [ ] Add npm scripts to `package.json`
- [ ] Test locally: `npm run test:analyze`

### Development
- [ ] Developers run before committing
- [ ] Verify reports in `./reports/`
- [ ] Fix issues based on guidance

### CI/CD
- [ ] Add GitHub/GitLab workflow
- [ ] Test gate blocks on threshold violation
- [ ] Tool comments on PR with results

### Team Adoption
- [ ] Demo tool to team
- [ ] Set threshold (default: 75)
- [ ] Share guidance document
- [ ] Start tracking scores weekly

---

## NEXT STEPS

1. **Copy the tool** to your monorepo
2. **Add npm scripts** to package.json
3. **Test locally** on one app
4. **Add to CI/CD** workflow
5. **Set threshold** (recommend 75)
6. **Monitor** for 2-3 weeks
7. **Adjust** based on team feedback

---

## SUPPORT

For issues:
1. Check troubleshooting section above
2. Review test requirements (coverage files)
3. Verify tsconfig.json structure
4. Check GitHub Actions logs

For questions:
1. See original documentation: `test-effectiveness-audit-skill.md`
2. See scoring rubric: `MULTI-APP-SCORING-RUBRIC.md`
3. See usage guide: `MULTI-APP-SCORING-USAGE-GUIDE.md`

Good luck! 🚀
