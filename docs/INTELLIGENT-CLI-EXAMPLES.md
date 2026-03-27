# INTELLIGENT CLI TOOL - PRACTICAL EXAMPLES
## Real-world usage scenarios for per-app/per-lib analysis

---

## SCENARIO 1: Developer Analyzing Their App Before Commit

### Step 1: Run the tool
```bash
$ npm run test:analyze
# Interactive menu appears

📁 Available options:
   1. Analyze app (e.g., apps/web-angular)
   2. Analyze library (e.g., libs/shared/ui)
   3. PR gate check (analyze changed paths)
   4. Compare multiple apps/libs

Enter choice (1-4): 1
Enter path (e.g., ./apps/web-angular): ./apps/web-angular
```

### Step 2: Automatic dependency detection
```
🔍 Analyzing: ./apps/web-angular

✅ Detected: APP - web-angular

📊 Deriving dependency graph...
  Found 5 path aliases
  ✓ feature/auth
  ✓ feature/dashboard
  ✓ shared/ui
  ✓ shared/utils
  ✓ shared/validators

✅ Found 5 dependencies
```

### Step 3: Test analysis runs
```
🧪 Running test analysis...
[Analysis complete - covers app + 5 dependencies]
```

### Step 4: Reports generated
```
📝 Generating reports...
  ✅ Markdown: ./reports/web-angular-2024-01-15.md
  ✅ JSON: ./reports/web-angular-2024-01-15.json
  ✅ HTML: ./reports/web-angular-2024-01-15.html
```

### Step 5: Developer guidance provided
```
╔════════════════════════════════════════════════════════════╗
║                        GUIDANCE                            ║
╚════════════════════════════════════════════════════════════╝

✓ GOOD: Test quality is solid
  → Minor improvements possible
  → Plan refactoring for next sprint

⚠️  DEPENDENCY IMPACT: Libraries are pulling quality DOWN by 8 points
  → Refactor weak dependencies first:
    • feature/dashboard (78.5)
    • feature/auth (75.2)
    • shared/ui (85.3) ✅

Top issues to fix:
  1. 23 shallow tests (.toBeTruthy)
  2. 5 empty mocks
```

### Result
Developer sees: "Hmm, feature/dashboard could be better. Let me check that first before committing."

---

## SCENARIO 2: PR Gate Blocks Merge Due to Low Score

### PR created with changes:
```
- Modified: apps/api-nestjs/src/service.ts
- Modified: libs/feature/users/src/user.service.ts
- Modified: libs/shared/validators/src/email.ts
```

### CI/CD Pipeline Runs
```bash
$ npm run test:pr-gate -- --base origin/main

🚀 PR Gate Check Mode

📝 Found 3 changed files

🎯 Affected entities:
  • ./apps/api-nestjs
  • ./libs/feature/users
  • ./libs/shared/validators

📊 Analyzing ./apps/api-nestjs...
  Score: 82.1 ✅ PASS (>= 75 threshold)

📊 Analyzing ./libs/feature/users...
  Score: 68.9 ❌ FAIL (< 75 threshold)

📊 Analyzing ./libs/shared/validators...
  Score: 88.7 ✅ PASS (>= 75 threshold)
```

### PR Gate Report
```json
{
  "timestamp": "2024-01-15T10:30:00Z",
  "passed": false,
  "results": [
    {
      "entity": "./apps/api-nestjs",
      "score": 82.1,
      "passed": true
    },
    {
      "entity": "./libs/feature/users",
      "score": 68.9,
      "passed": false
    },
    {
      "entity": "./libs/shared/validators",
      "score": 88.7,
      "passed": true
    }
  ]
}
```

### GitHub Comment on PR
```
## 🧪 Test Effectiveness Gate

❌ GATE FAILED - Cannot merge

✅ apps/api-nestjs: 82.1/100
❌ libs/feature/users: 68.9/100
✅ libs/shared/validators: 88.7/100

### Action Required

libs/feature/users scored 68.9/100 (threshold: 75)
Gap: 6.1 points

**Top Issues:**
- 12 .toBeTruthy() assertions
- 3 empty mocks {}
- 2 skipped tests

**Recommendation:**
1. Replace .toBeTruthy() with specific assertions (effort: 2 hrs)
2. Replace empty mocks with realistic data (effort: 1 hr)
3. Unskip 2 tests (effort: 0.5 hrs)

Total estimated effort: 3.5 hours to reach 75+

Please fix and push again!
```

### Developer's Action
```
Developer sees the comment and:
1. Makes the 3 recommended fixes (3.5 hours of work)
2. Runs: npm run test:analyze:lib -- ./libs/feature/users
3. New score: 76.2 ✅
4. Pushes code again
5. PR gate re-runs automatically
6. Gate PASSES, PR can merge!
```

---

## SCENARIO 3: Library Quality Improves, Lifts Dependent Apps

### Team refactors shared/ui library

Before:
```
shared/ui: 75.2/100 (B)
  ↓
Used by:
  • web-angular: 78.5/100
  • admin-angular: 71.3/100
  • portal-angular: 76.1/100
```

After refactoring (8 hours of work):
```
shared/ui: 88.1/100 (A)
  ↓
Auto-benefits:
  • web-angular: 78.5 → 82.3 (+3.8)
  • admin-angular: 71.3 → 76.5 (+5.2)
  • portal-angular: 76.1 → 83.2 (+7.1)
```

### Tool detects this
```bash
$ npm run test:pr-gate -- --base origin/main

📝 Changed files in shared/ui
🎯 Affected entities:
  • ./libs/shared/ui
  • ./apps/web-angular (depends on shared/ui)
  • ./apps/admin-angular (depends on shared/ui)
  • ./apps/portal-angular (depends on shared/ui)

Analyzing 4 entities...

Dependency Impact Report:
====================================
Entity              Before  After   Change
====================================
shared/ui           75.2    88.1    +12.9 ✅✅✅
web-angular         78.5    82.3    +3.8  ✅
admin-angular       71.3    76.5    +5.2  ✅
portal-angular      76.1    83.2    +7.1  ✅✅
====================================

Total Quality Improvement: +7.25 points across 4 entities!
One library refactoring benefited 3 dependent apps.
```

---

## SCENARIO 4: Quarterly Review - Tracking Improvements

### Weekly snapshots collected:
```csv
Week 1:  shared/ui: 75.2, web-angular: 78.5, api-nestjs: 82.1, avg: 78.6
Week 2:  shared/ui: 76.1, web-angular: 78.8, api-nestjs: 82.3, avg: 79.1
Week 3:  shared/ui: 78.5, web-angular: 79.5, api-nestjs: 82.8, avg: 80.3
Week 4:  shared/ui: 88.1, web-angular: 82.3, api-nestjs: 85.2, avg: 85.2
```

### Dashboard shows
```
Monorepo Quality Trend (Last 4 Weeks)
=========================================
85 |              ╱──────
80 |      ╱─────╱
75 |    ╱
70 |  ╱
   └─────────────────────
   W1   W2   W3   W4
   
Trend: +6.6 points (8.4% improvement)

Top Improvers:
  🏆 shared/ui: +12.9 points (refactoring completed)
  🥈 api-nestjs: +3.1 points (steady improvement)
  🥉 web-angular: +3.8 points (dependency benefit)

Still Needs Work:
  🔴 admin-angular: 71.3/100 (C+)
  🔴 feature/users: 68.9/100 (C+)

Action Plan Next Month:
  1. Deep dive into admin-angular (requires 8-10 hrs work)
  2. Pair-program feature/users refactoring (shared learning)
  3. Maintain shared/ui at A+ level
```

---

## SCENARIO 5: New Feature Library Onboarding

### New team creates feature/payments library

First submission:
```bash
$ npm run test:pr-gate

📊 Analyzing ./libs/feature/payments...
  Score: 54.3 ❌ FAIL

Gate Comment:
❌ New library feature/payments scores 54.3/100 (F)

This is below the minimum acceptable threshold of 75.

As a new library, this should meet the same standard as others.

Top Issues:
- 0 test files found ⚠️
- No coverage data

Action:
Please write tests for your payment library:
1. Unit tests for PaymentService (3-5 hrs)
2. Unit tests for PaymentController (2-3 hrs)
3. Integration tests (2-3 hrs)

Estimated effort: 7-11 hours to reach 75+

We're here to help! Pair with [experienced developer] for guidance.
```

### Team receives guidance
- Gate explains the standard clearly
- Provides specific action items
- Offers help/mentoring
- No surprises on code review

### Team delivers tests (2 days work)
```bash
$ npm run test:pr-gate

📊 Analyzing ./libs/feature/payments...
  Score: 78.5 ✅ PASS

✅ Welcome! New library meets our testing standards.
```

---

## SCENARIO 6: Developer Compares Multiple Apps

```bash
$ npm run test:analyze

Enter choice (1-4): 4
Enter paths (comma-separated): ./apps/web-angular, ./apps/admin-angular, ./apps/api-nestjs

📊 Comparing 3 entities...

╔════════════════════════════════════════════════════════════╗
║                   COMPARISON RESULTS                       ║
╚════════════════════════════════════════════════════════════╝

web-angular              82.3/100 A-
api-nestjs              85.2/100 A
admin-angular           71.3/100 C+

Winner: api-nestjs (best test practices)
Behind: admin-angular (needs 13.9 points improvement)

Insights:
- API testing is stronger than UI testing (expected)
- api-nestjs could be reference for others
- admin-angular mirrors web-angular but lower (investigation needed)
```

---

## SCENARIO 7: Preventing Regression in Critical Library

### shared/validators is used by everyone
Currently: 92.1/100 (A+)

### Set stricter threshold
```bash
$ npm run test:pr-gate -- --threshold 90

# This library must stay at 90+ because it impacts everything
```

### Someone removes test accidentally
```
Modified: libs/shared/validators/src/email.validator.test.ts
(accidentally deleted 10 tests)

$ npm run test:pr-gate -- --threshold 90

📊 Analyzing ./libs/shared/validators...
  Score: 85.3 ⚠️ FAIL (was 92.1, down 6.8 points)

❌ REGRESSION DETECTED in critical library!

shared/validators is used by:
  • web-angular
  • admin-angular
  • api-nestjs
  • portal-app

Regression will impact 4 apps.

Action: Restore the deleted tests or provide equivalent coverage.
```

### Developer restores tests immediately
```
Git restore src/email.validator.test.ts

$ npm run test:pr-gate -- --threshold 90

📊 Analyzing ./libs/shared/validators...
  Score: 92.1 ✅ BACK TO NORMAL

✅ Regression fixed. Library restored to A+ status.
```

---

## SCENARIO 8: Team Sets Policy

### Team meeting decides:
```
New Policy: Every PR must pass test effectiveness gate

Thresholds:
  • Apps: 75 minimum (B)
  • Feature libs: 75 minimum (B)
  • Shared libs: 85 minimum (A-)

Exceptions:
  • New code (first 2 weeks): threshold = 70
  • Refactoring: can reduce threshold by 5 points temporarily
  • Emergency fixes: must have approval + plan to improve

Review process:
  1. Gate passes automatically → approve
  2. Gate fails → author fixes tests
  3. No manual bypass allowed (maintains standards)
```

### Result after 4 weeks:
```
All apps above threshold ✅
Test quality as conversation starter
  "Can we discuss why feature/auth scored 72 last week?"
  "Let's focus on this for next sprint"

Replaced coverage conversations with quality conversations
```

---

## KEY TAKEAWAYS

### For Individual Developers
✅ Run `npm run test:analyze` before committing  
✅ Fix issues identified in the guidance  
✅ Use reports to discuss with team  

### For Code Review
✅ Gate passes = trust test quality, review logic  
✅ Gate fails = comment explains what to fix  
✅ No subjective arguments about "good enough"  

### For Teams
✅ Set clear threshold (75 for apps, 85 for libs)  
✅ Monitor trends (should go up over time)  
✅ Use PR gate as enforcement, not punishment  

### For Architects
✅ Track which libraries lift/drag quality  
✅ Prioritize refactoring by dependency impact  
✅ Use data to make strategic decisions  

---

Good luck with your implementation! 🚀
